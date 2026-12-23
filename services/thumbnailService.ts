import { ThumbnailConcept, ThumbnailResult } from '../types';

const WIDTH = 1280;
const HEIGHT = 720;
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

export async function extractVideoFrames(videoFile: File, numFrames = 3): Promise<string[]> {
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

async function loadImage(url: string, errorMessage: string): Promise<HTMLImageElement> {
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

/** Splits the headline over one or two lines, keeping them as even as possible. */
function splitHeadline(headline: string): string[] {
  const words = headline.toUpperCase().split(/\s+/).filter(Boolean);
  if (words.length < 2 || words.join(' ').length <= 10) return [words.join(' ')];
  const splits = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]);
  const longest = (lines: string[]) => Math.max(...lines.map((line) => line.length));
  return splits.reduce((best, lines) => (longest(lines) < longest(best) ? lines : best));
}

/** Crops the picture to 1280x720 and prints the headline on it, so the spelling is always right. */
async function composeThumbnail(imageBase64: string, headline: string): Promise<string> {
  // The browser detects the real format; the declared type does not matter.
  const image = await loadImage(
    `data:image/jpeg;base64,${imageBase64}`,
    'The generated image was damaged. Please try again.',
  );
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d')!;

  const scale = Math.max(WIDTH / image.naturalWidth, HEIGHT / image.naturalHeight);
  const w = image.naturalWidth * scale;
  const h = image.naturalHeight * scale;
  ctx.drawImage(image, (WIDTH - w) / 2, (HEIGHT - h) / 2, w, h);

  const shade = ctx.createLinearGradient(0, HEIGHT * 0.5, 0, HEIGHT);
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.65)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const lines = splitHeadline(headline);
  const font = (px: number) => `900 ${px}px 'Archivo Variable', Arial, sans-serif`;
  await document.fonts.load(font(100)).catch(() => undefined);
  const fits = (px: number) => {
    ctx.font = font(px);
    return lines.every((line) => ctx.measureText(line).width <= WIDTH - 120);
  };
  let size = 150;
  while (size > 40 && !fits(size)) size -= 5;
  ctx.font = font(size);

  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.18;
  ctx.strokeStyle = '#000';
  lines.forEach((line, i) => {
    const y = HEIGHT - 50 - (lines.length - 1 - i) * size * 1.05;
    ctx.strokeText(line, 60, y);
    ctx.fillStyle = i === lines.length - 1 ? '#FFE600' : '#FFFFFF';
    ctx.fillText(line, 60, y);
  });

  return canvas.toDataURL('image/jpeg', 0.9);
}

/** One analysis call, then one image call per concept. Keeps whatever succeeds. */
export async function generateThumbnails(input: {
  videoFrames: string[];
  referenceImage?: string;
  onStatus: (status: string) => void;
}): Promise<{ thumbnails: ThumbnailResult[]; warning?: string }> {
  input.onStatus('Finding the hook');
  const { concepts } = await post<{ concepts: ThumbnailConcept[] }>('/api/analyze', { frames: input.videoFrames });

  let done = 0;
  const showProgress = () => input.onStatus(`Making thumbnails, ${done} of ${concepts.length} done`);
  showProgress();

  const settled = await Promise.allSettled(
    concepts.map(async (concept, i): Promise<ThumbnailResult> => {
      const { image } = await post<{ image: string }>('/api/image', {
        scene: concept.scene,
        frame: input.videoFrames[i % input.videoFrames.length],
        referenceImage: input.referenceImage,
      });
      const imageUrl = await composeThumbnail(image, concept.headline);
      done += 1;
      showProgress();
      return { id: `${Date.now()}-${i + 1}`, imageUrl, title: concept.title };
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
