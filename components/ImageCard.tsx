import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, Check, Copy, Download } from 'lucide-react';
import { drawThumbnail, toJpeg } from '../services/compose';
import type { TextStyle, ThumbnailResult, Watermark } from '../types';

const STYLES: [TextStyle, string][] = [
  ['bold', 'Bold'],
  ['block', 'Block'],
  ['clean', 'Clean'],
];

interface ImageCardProps {
  result: ThumbnailResult;
  index: number;
  watermark: Watermark;
  logo: HTMLImageElement | null;
}

export const ImageCard: React.FC<ImageCardProps> = ({ result, index, watermark, logo }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [headline, setHeadline] = useState(result.headline);
  const [style, setStyle] = useState(result.style);
  const [side, setSide] = useState(result.side);
  const [labels, setLabels] = useState(result.labels);
  const [layout, setLayout] = useState(result.layout);
  const versus = layout === 'versus';
  const fullWidth = layout === 'banner' || layout === 'poster';
  const nextPlace = fullWidth ? (layout === 'banner' ? 'to top' : 'to bottom') : side === 'left' ? 'right' : 'left';
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    drawThumbnail(canvasRef.current!, { ...result, headline, style, side, labels, layout }, watermark, logo);
  }, [result, headline, style, side, labels, layout, watermark, logo]);

  const moveText = () => {
    if (fullWidth) setLayout(layout === 'banner' ? 'poster' : 'banner');
    else setSide(side === 'left' ? 'right' : 'left');
  };

  const download = async () => {
    const url = URL.createObjectURL(await toJpeg(canvasRef.current!));
    const link = document.createElement('a');
    link.href = url;
    link.download = `thumbnail-${index + 1}.jpg`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  const copyTitle = async () => {
    try {
      await navigator.clipboard.writeText(result.title);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access was refused; the title can still be selected by hand.
    }
  };

  return (
    <article className="card rise overflow-hidden" style={{ '--delay': `${index * 0.08}s` } as React.CSSProperties}>
      <canvas ref={canvasRef} role="img" aria-label={`Thumbnail: ${headline || result.title}`} className="block aspect-video w-full" />
      <div className="space-y-4 p-5">
        <h3 className="text-lg font-bold leading-snug">{result.title}</h3>
        {versus && (
          <div className="grid grid-cols-2 gap-3">
            {labels.map((label, i) => (
              <input
                key={i}
                value={label}
                onChange={(e) => setLabels(labels.map((old, j) => (j === i ? e.target.value : old)))}
                maxLength={24}
                aria-label={i === 0 ? 'Left label' : 'Right label'}
                placeholder="No label"
                className={`field font-semibold uppercase ${i === 0 ? 'border-red-700' : 'border-green-700'}`}
              />
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-3">
          <input
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            maxLength={40}
            aria-label="Headline on the thumbnail"
            placeholder="No headline"
            className="field min-w-0 flex-1 basis-52 font-semibold uppercase"
          />
          <div role="group" aria-label="Headline style" className="flex rounded-xl border border-neutral-700 p-1">
            {STYLES.map(([value, label]) => (
              <button key={value} aria-pressed={style === value} onClick={() => setStyle(value)} className="segment">
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={download} className="btn btn-primary px-4 py-2.5 text-sm">
            <Download className="size-4" aria-hidden="true" /> Download
          </button>
          {!versus && (
            <button onClick={moveText} className="btn btn-quiet px-4 py-2.5 text-sm">
              <ArrowLeftRight className="size-4" aria-hidden="true" /> Move text {nextPlace}
            </button>
          )}
          <button onClick={copyTitle} className="btn btn-quiet px-4 py-2.5 text-sm">
            {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy title'}
          </button>
        </div>
      </div>
    </article>
  );
};
