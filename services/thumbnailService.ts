import type { Layout, ThumbnailConcept, ThumbnailResult } from '../types';
import { loadHeadlineFont } from './compose';

/** Images sent to the models are shrunk to this, which keeps uploads and usage small. */
const MAX_INPUT_SIDE = 512;
const VIDEO_TIMEOUT_MS = 15_000;

const VIDEO_ERROR = 'Could not read this video. Try a standard H.264 MP4 file.';

function toSmallJpeg(source: CanvasImageSource, width: number, height: number): string {
  const scale = Math.min(1, MAX_INPUT_SIDE / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  canvas.getContext('2d')!.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.85).split(',')[1];
}

/** Starts an action on the video and waits for the event it causes. */
function waitForVideo(video: HTMLVideoElement, event: string, start: () => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const cleanUp = () => {
      clearTimeout(timer);
      video.removeEventListener(event, onEvent);
      video.removeEventListener('error', onError);
    };
    const onEvent = () => {
      cleanUp();
      resolve();
    };
    const onError = () => {
      cleanUp();
      reject(new Error(VIDEO_ERROR));
    };
    const timer = setTimeout(onError, VIDEO_TIMEOUT_MS);
    video.addEventListener(event, onEvent);
    video.addEventListener('error', onError);
    start();
  });
}

export async function extractVideoFrames(videoFile: File, numFrames = 6): Promise<string[]> {
  const video = document.createElement('video');
  const url = URL.createObjectURL(videoFile);
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';

  try {
    await waitForVideo(video, 'loadeddata', () => {
      video.src = url;
      video.load();
    });
    // Browser-recorded WebM files report no duration until you seek past the end.
    if (!Number.isFinite(video.duration)) {
      await waitForVideo(video, 'seeked', () => {
        video.currentTime = 1e7;
      });
    }
    if (!video.videoWidth || !Number.isFinite(video.duration)) throw new Error(VIDEO_ERROR);

    const frames: string[] = [];
    for (let i = 1; i <= numFrames; i++) {
      await waitForVideo(video, 'seeked', () => {
        video.currentTime = (video.duration * i) / (numFrames + 1);
      });
      frames.push(toSmallJpeg(video, video.videoWidth, video.videoHeight));
    }
    return frames;
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}

export async function loadImage(url: string, errorMessage: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
  } catch {
    throw new Error(errorMessage);
  }
  return image;
}

export async function imageFileToBase64(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url, 'Could not read the reference image. Try a JPEG or PNG.');
    return toSmallJpeg(image, image.naturalWidth, image.naturalHeight);
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function post<T>(path: string, body: object): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Could not reach the server. Check your connection and try again.');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new Error(data?.error ?? 'The server returned an error. Please try again.');
  }
  return data as T;
}

/** Gets the public stills and title of a YouTube video. */
export async function getYouTubeVideo(url: string): Promise<{ title: string; frames: string[] }> {
  const { title, frames } = await post<{ title: string; frames: string[] }>('/api/youtube', { url });
  const cropped = await Promise.all(
    frames.map(async (frame) => {
      const image = await loadImage(`data:image/jpeg;base64,${frame}`, 'Could not read the frames of that video.');
      // Stills are 4:3 with black bars above and below, so keep only the 16:9 middle.
      const { naturalWidth: width, naturalHeight } = image;
      const height = Math.min(naturalHeight, Math.round((width * 9) / 16));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d')!.drawImage(image, 0, -(naturalHeight - height) / 2);
      return toSmallJpeg(canvas, width, height);
    }),
  );
  return { title, frames: cropped };
}

/** Shrinks a logo and keeps its transparency. */
export async function logoToDataUrl(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const logo = await loadImage(url, 'Could not read that logo. Try a PNG.');
    const scale = Math.min(1, 440 / Math.max(logo.naturalWidth, logo.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(logo.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(logo.naturalHeight * scale));
    canvas.getContext('2d')!.drawImage(logo, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** One analysis call, then one image call per concept. Keeps whatever succeeds. */
export async function generateThumbnails(input: {
  videoFrames: string[];
  /** What the video is about, in the creator's words or from its YouTube title. */
  context: string;
  /** Headlines already shown for this video, so a second run brings new ideas. */
  avoid: string[];
  usedLayouts: Layout[];
  referenceImage?: string;
  onStatus: (status: string) => void;
}): Promise<{ thumbnails: ThumbnailResult[]; warning?: string }> {
  input.onStatus('Finding the hook');
  const [{ concepts }] = await Promise.all([
    post<{ concepts: ThumbnailConcept[] }>('/api/analyze', {
      frames: input.videoFrames,
      context: input.context,
      avoid: input.avoid,
      usedLayouts: input.usedLayouts,
    }),
    loadHeadlineFont(),
  ]);

  let done = 0;
  const showProgress = () => input.onStatus(concepts.length === 1 ? 'Making your thumbnail' : `Making thumbnails, ${done} of ${concepts.length} done`);
  showProgress();

  const settled = await Promise.allSettled(
    concepts.map(async (concept, i): Promise<ThumbnailResult> => {
      const { layout, look, side, panels, title, headline, highlight, accent } = concept;
      // Drawn and game looks copy the style of the frame, so they always need it.
      const needsFrame = concept.useFrame || look === 'animation' || look === 'game';
      const scenes = layout === 'versus' ? panels.map((panel) => panel.scene) : [concept.scene];
      const images: HTMLImageElement[] = [];
      for (const scene of scenes) {
        const [previous] = images;
        const { image } = await post<{ image: string }>('/api/image', {
          scene,
          look,
          layout,
          side,
          frame: needsFrame ? input.videoFrames[concept.frame] : undefined,
          referenceImage: input.referenceImage,
          // The second panel copies the first, so both show the same person.
          previousPanel: previous && toSmallJpeg(previous, previous.naturalWidth, previous.naturalHeight),
        });
        // The browser detects the real format; the declared type does not matter.
        images.push(
          await loadImage(`data:image/jpeg;base64,${image}`, 'The generated image was damaged. Please try again.'),
        );
      }
      done += 1;
      showProgress();
      return {
        id: `${Date.now()}-${i + 1}`,
        images,
        labels: panels.map((panel) => panel.label),
        layout,
        style: concept.lettering,
        title,
        headline,
        highlight,
        side,
        accent,
      };
    }),
  );

  const thumbnails = settled.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
  const failure = settled.find((r): r is PromiseRejectedResult => r.status === 'rejected');
  if (failure && thumbnails.length === 0) throw failure.reason;
  return {
    thumbnails,
    warning: failure && `Only ${thumbnails.length} of ${concepts.length} thumbnails were made. ${failure.reason.message}`,
  };
}
