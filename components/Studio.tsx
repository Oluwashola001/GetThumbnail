import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowLeft, Film, Loader2, Upload, UserRound, X, Zap } from 'lucide-react';
import { extractVideoFrames, generateThumbnails, imageFileToBase64 } from '../services/thumbnailService';
import { ThumbnailResult } from '../types';
import { ImageCard } from './ImageCard';
import { Logo } from './Logo';

interface FilePickerProps {
  label: string;
  hint: string;
  accept: string;
  kind: 'video' | 'image';
  icon: React.ReactNode;
  file: File | null;
  disabled: boolean;
  onPick: (file: File | null) => void;
  onError: (message: string) => void;
}

const FilePicker: React.FC<FilePickerProps> = ({ label, hint, accept, kind, icon, file, disabled, onPick, onError }) => {
  const [dragging, setDragging] = useState(false);
  const preview = useMemo(() => (file && kind === 'image' ? URL.createObjectURL(file) : null), [file, kind]);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  const pick = (picked?: File) => {
    if (!picked || disabled) return;
    // Some systems report no type for valid files, so only reject a type that is clearly wrong.
    if (picked.type && !picked.type.startsWith(`${kind}/`)) {
      onError(`That file is not ${kind === 'video' ? 'a video' : 'an image'}.`);
      return;
    }
    onPick(picked);
  };

  return (
    <div className="relative">
      <label
        className={`drop flex items-center gap-4 rounded-2xl border-2 border-dashed p-5 pr-14 transition-colors ${
          disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-white'
        } ${dragging ? 'border-hook bg-neutral-900' : file ? 'border-solid border-neutral-600 bg-neutral-900' : 'border-neutral-700'}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          pick(e.dataTransfer.files[0]);
        }}
      >
        <input
          type="file"
          accept={accept}
          disabled={disabled}
          className="sr-only"
          onChange={(e) => {
            pick(e.target.files?.[0]);
            e.target.value = ''; // Lets the same file be picked again after removing it.
          }}
        />
        <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-neutral-800">
          {preview ? <img src={preview} alt="" className="size-full object-cover" /> : icon}
        </span>
        <span className="min-w-0">
          <span className="block font-semibold">{label}</span>
          <span className="block truncate text-sm text-neutral-400">{file ? file.name : hint}</span>
        </span>
      </label>
      {file && !disabled && (
        <button
          onClick={() => onPick(null)}
          aria-label={`Remove ${file.name}`}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-neutral-400 hover:bg-neutral-800 hover:text-white"
        >
          <X className="size-5" />
        </button>
      )}
    </div>
  );
};

export const Studio: React.FC = () => {
  const [video, setVideo] = useState<File | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [results, setResults] = useState<ThumbnailResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const busy = status !== null;

  const generate = async () => {
    if (!video) {
      setError('Add a video first.');
      return;
    }
    setError(null);
    setResults([]);
    setStatus('Reading your video');
    try {
      const videoFrames = await extractVideoFrames(video, 3);
      const referenceImage = photo ? await imageFileToBase64(photo) : undefined;
      const { thumbnails, warning } = await generateThumbnails({ videoFrames, referenceImage, onStatus: setStatus });
      setResults(thumbnails);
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

      <main className="mx-auto grid max-w-6xl items-start gap-10 px-5 py-10 md:px-8 lg:grid-cols-[22rem_1fr]">
        <div className="lg:sticky lg:top-26">
          <h1 className="display text-5xl">Drop it. Hook them.</h1>
          <p className="mt-4 text-neutral-400">Add your video and get three thumbnails with titles.</p>
          <div className="mt-8 space-y-3">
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
                <Zap className="size-5 fill-current" aria-hidden="true" /> {results.length ? 'Make three more' : 'Make my thumbnails'}
              </>
            )}
          </button>
        </div>

        <section aria-label="Results">
          <p role="status" className={busy ? 'mb-5 text-lg font-semibold' : 'sr-only'}>
            {status ? `${status}…` : ''}
          </p>
          {results.length > 0 ? (
            <div className="space-y-5">
              {results.map((result, i) => (
                <ImageCard key={result.id} result={result} index={i} />
              ))}
            </div>
          ) : (
            <div className="card flex aspect-video flex-col items-center justify-center p-6 text-center">
              {busy ? (
                <Loader2 className="size-10 animate-spin text-brand" aria-hidden="true" />
              ) : (
                <>
                  <p className="display text-3xl md:text-5xl">Your next hook lands here.</p>
                  <p className="mt-4 text-neutral-400">Three thumbnails, three titles, one video.</p>
                </>
              )}
            </div>
          )}
        </section>
      </main>
    </>
  );
};
