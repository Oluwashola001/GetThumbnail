import React, { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { ThumbnailResult } from '../types';

export const ImageCard: React.FC<{ result: ThumbnailResult; index: number }> = ({ result, index }) => {
  const [copied, setCopied] = useState(false);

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
    <article className="card rise overflow-hidden" style={{ animationDelay: `${index * 0.08}s` }}>
      <img src={result.imageUrl} alt={`Thumbnail for “${result.title}”`} width={1280} height={720} className="aspect-video w-full" />
      <div className="flex flex-wrap items-center justify-between gap-4 p-5">
        <h3 className="min-w-0 flex-1 basis-64 text-lg font-bold leading-snug">{result.title}</h3>
        <div className="flex gap-2">
          <button onClick={copyTitle} className="btn btn-quiet px-4 py-2.5 text-sm">
            {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy title'}
          </button>
          <a href={result.imageUrl} download={`thumbnail-${result.id}.jpg`} className="btn btn-primary px-4 py-2.5 text-sm">
            <Download className="size-4" aria-hidden="true" /> Download
          </a>
        </div>
      </div>
    </article>
  );
};
