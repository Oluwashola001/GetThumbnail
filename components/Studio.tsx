import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowLeft, Film, Loader2, Upload, UserRound, Zap } from 'lucide-react';
import {
  extractVideoFrames,
  generateThumbnails,
  getYouTubeVideo,
  imageFileToBase64,
  loadImage,
} from '../services/thumbnailService';
import type { Layout, ThumbnailResult, Watermark } from '../types';
import { FilePicker } from './FilePicker';
import { ImageCard } from './ImageCard';
import { Logo } from './Logo';
import { WatermarkPanel } from './WatermarkPanel';

const WATERMARK_KEY = 'getthumbnail:watermark';
const NO_WATERMARK: Watermark = { enabled: false, text: '', logo: null, corner: 'top-left', opacity: 80 };

function readWatermark(): Watermark {
  try {
    return { ...NO_WATERMARK, ...JSON.parse(localStorage.getItem(WATERMARK_KEY) ?? '{}') };
  } catch {
    return NO_WATERMARK;
  }
}

export const Studio: React.FC = () => {
  const [source, setSource] = useState<'file' | 'link'>('file');
  const [video, setVideo] = useState<File | null>(null);
  const [link, setLink] = useState('');
  const [about, setAbout] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [watermark, setWatermark] = useState(readWatermark);
  const [logo, setLogo] = useState<HTMLImageElement | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [results, setResults] = useState<ThumbnailResult[]>([]);
  /** Which video the headlines below were made for, so "try a new idea" avoids repeats. */
  const [history, setHistory] = useState<{ video: File | string | null; headlines: string[]; layouts: Layout[] }>({
    video: null,
    headlines: [],
    layouts: [],
  });
  const [error, setError] = useState<string | null>(null);
  const resultsRef = useRef<HTMLElement>(null);
  const busy = status !== null;

  // The generate button is far down the form, so bring finished thumbnails into view.
  useEffect(() => {
    if (results.length) resultsRef.current?.scrollIntoView();
  }, [results]);

  useEffect(() => {
    try {
      localStorage.setItem(WATERMARK_KEY, JSON.stringify(watermark));
    } catch {
      // Storage is full or blocked; the watermark still works for this visit.
    }
  }, [watermark]);

  useEffect(() => {
    let current = true;
    setLogo(null);
    if (watermark.logo) {
      loadImage(watermark.logo, 'Could not read that logo.').then(
        (image) => current && setLogo(image),
        () => undefined,
      );
    }
    return () => {
      current = false;
    };
  }, [watermark.logo]);

  const generate = async () => {
    const currentVideo = source === 'file' ? video : link.trim();
    if (!currentVideo) {
      setError(source === 'file' ? 'Add a video first.' : 'Paste a YouTube link first.');
      return;
    }
    setError(null);
    setStatus('Reading your video');
    try {
      const { frames, title } =
        typeof currentVideo === 'string'
          ? await getYouTubeVideo(currentVideo)
          : { frames: await extractVideoFrames(currentVideo), title: '' };
      const context = [about.trim(), title && `Current YouTube title: ${title}`].filter(Boolean).join('. ');
      const sameVideo = history.video === currentVideo;
      const avoid = sameVideo ? history.headlines : [];
      const { thumbnails, warning } = await generateThumbnails({
        videoFrames: frames,
        context,
        avoid,
        usedLayouts: sameVideo ? history.layouts : [],
        referenceImage: photo ? await imageFileToBase64(photo) : undefined,
        onStatus: setStatus,
      });
      setResults(thumbnails);
      setHistory({
        video: currentVideo,
        headlines: [...avoid, ...thumbnails.map((t) => t.headline)],
        // Only the last few, so every layout comes round again.
        layouts: [...(sameVideo ? history.layouts : []), ...thumbnails.map((t) => t.layout)].slice(-3),
      });
      if (warning) setError(warning);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setStatus(null);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-line bg-black">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 md:px-8">
          <Logo />
          <a href="#" className="flex items-center gap-2 text-sm font-medium text-neutral-400 hover:text-white">
            <ArrowLeft className="size-4" aria-hidden="true" /> Back to home
          </a>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl items-start gap-10 px-5 py-10 md:px-8 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <div>
          <h1 className="display text-5xl">Drop it. Hook them.</h1>
          <p className="mt-4 text-neutral-400">Add your video and get one standout thumbnail with a title.</p>

          <div className="mt-8 space-y-3">
            <div role="group" aria-label="Video source" className="grid grid-cols-2 rounded-xl border border-neutral-700 p-1">
              <button aria-pressed={source === 'file'} disabled={busy} onClick={() => setSource('file')} className="segment">
                Upload a file
              </button>
              <button aria-pressed={source === 'link'} disabled={busy} onClick={() => setSource('link')} className="segment">
                YouTube link
              </button>
            </div>

            {source === 'file' ? (
              <FilePicker
                label="Your video"
                hint="Drop it here or browse"
                accept="video/mp4,video/quicktime,video/webm"
                kind="video"
                icon={video ? <Film className="size-6 text-hook" /> : <Upload className="size-6" />}
                file={video}
                disabled={busy}
                onPick={(file) => {
                  setVideo(file);
                  setError(null);
                }}
                onError={setError}
              />
            ) : (
              <input
                type="url"
                inputMode="url"
                value={link}
                disabled={busy}
                onChange={(e) => {
                  setLink(e.target.value);
                  setError(null);
                }}
                onKeyDown={(e) => e.key === 'Enter' && generate()}
                aria-label="YouTube link"
                placeholder="https://youtube.com/watch?v=…"
                className="field py-4"
              />
            )}

            <label className="block">
              <span className="mb-2 mt-5 block text-sm font-semibold">
                What’s your video about?
              </span>
              <textarea
                value={about}
                disabled={busy}
                onChange={(e) => setAbout(e.target.value)}
                maxLength={1200}
                rows={6}
                placeholder="Explain it in your own words: what happens, who it’s for, any key numbers or results, and what viewers will find out by the end."
                className="field resize-none"
              />
              <span className="mt-2 block text-sm text-neutral-400">
                The AI can’t hear your video, so it plans your hooks from this. More detail means better thumbnails.
              </span>
            </label>

            <FilePicker
              label="Your face (optional)"
              hint="A clear, well-lit photo"
              accept="image/*"
              kind="image"
              icon={<UserRound className="size-6" />}
              file={photo}
              disabled={busy}
              onPick={(file) => {
                setPhoto(file);
                setError(null);
              }}
              onError={setError}
            />
            <WatermarkPanel value={watermark} onChange={setWatermark} onError={setError} />
          </div>

          {error && (
            <p role="alert" className="mt-4 flex gap-3 rounded-xl border border-red-800 bg-red-950 p-4 text-sm text-red-100">
              <AlertCircle className="size-5 shrink-0" aria-hidden="true" /> {error}
            </p>
          )}

          <button onClick={generate} disabled={busy} className="btn btn-primary mt-5 w-full text-lg disabled:bg-neutral-800 disabled:text-neutral-400">
            {busy ? (
              <>
                <Loader2 className="size-5 animate-spin" aria-hidden="true" /> Working on it
              </>
            ) : (
              <>
                <Zap className="size-5 fill-current" aria-hidden="true" /> {results.length ? 'Try a new idea' : 'Make my thumbnail'}
              </>
            )}
          </button>
        </div>

        <section ref={resultsRef} aria-label="Results" className="self-stretch">
          {/* Until there are results, this stays in view while the form scrolls. */}
          <div className={results.length ? '' : 'lg:sticky lg:top-26'}>
            <p role="status" className={busy ? 'mb-5 text-lg font-semibold' : 'sr-only'}>
              {status ? `${status}…` : ''}
            </p>
            {results.length > 0 ? (
              <div className="space-y-5">
                {results.map((result, i) => (
                  <ImageCard key={result.id} result={result} index={i} watermark={watermark} logo={logo} />
                ))}
              </div>
            ) : (
              <div className="card flex aspect-video flex-col items-center justify-center p-6 text-center">
                {busy ? (
                  <Loader2 className="size-10 animate-spin text-brand" aria-hidden="true" />
                ) : (
                  <>
                    <p className="display text-3xl md:text-5xl">Your next hook lands here.</p>
                    <p className="mt-4 text-neutral-400">One thumbnail and a title, built to be clicked.</p>
                  </>
                )}
              </div>
            )}
          </div>
        </section>
      </main>
    </>
  );
};
