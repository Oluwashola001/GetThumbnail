import React from 'react';

export type SampleKind = 'raw' | 'wide' | 'close' | 'edge';

/** Which part of the drawing each version shows: same scene, different crop. */
const CROPS: Record<SampleKind, string> = {
  raw: '0 0 640 360',
  wide: '120 40 512 288',
  close: '290 62 256 144',
  edge: '215 40 384 216',
};

const HOOKS: Record<Exclude<SampleKind, 'raw'>, [string, string]> = {
  wide: ['14 hours', 'no rope'],
  close: ["Don't", 'look down'],
  edge: ['One', 'wrong step'],
};

/** An illustrated example (not AI output) of one video frame turned into different thumbnails. */
export const SampleThumbnail: React.FC<{ kind: SampleKind; className?: string }> = ({ kind, className = '' }) => {
  const raw = kind === 'raw';
  const hook = raw ? null : HOOKS[kind];
  const colors = raw
    ? { sky: '#77797c', sun: '#8b8d90', far: '#626467', near: '#4c4e51', climber: '#3a3c3e', pack: '#55575a' }
    : { sky: '#b80000', sun: '#ffe600', far: '#5c0000', near: '#0a0a0a', climber: '#ffffff', pack: '#ff0000' };

  return (
    <div
      role="img"
      aria-label={hook ? `Example thumbnail with the words ${hook.join(' ')}` : 'A plain, grey video screenshot'}
      className={`@container relative aspect-video overflow-hidden rounded-xl ${className}`}
    >
      <svg viewBox={CROPS[kind]} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden="true">
        <rect width="640" height="360" fill={colors.sky} />
        <circle cx="425" cy="135" r="92" fill={colors.sun} />
        <path d="M0 260 90 150 150 205 250 95 360 240 470 170 560 235 640 180V360H0Z" fill={colors.far} />
        <path d="M150 360 250 292 300 240 345 222 372 168 398 158 440 158 452 190 500 214 520 268 580 300 640 360Z" fill={colors.near} />
        <g stroke={colors.climber} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M421 118 419 137 408 156M419 137 431 156" />
          <path d="M421 118 404 108 396 92M421 118 439 110 448 94" />
        </g>
        <circle cx="422" cy="100" r="9" fill={colors.climber} />
        <rect x="413" y="112" width="15" height="19" rx="4" fill={colors.pack} />
      </svg>
      {hook && (
        <div className="display absolute bottom-[6cqw] left-[5cqw] text-[13cqw] uppercase leading-[0.9]" aria-hidden="true">
          <div className="hook-text text-white">{hook[0]}</div>
          <div className="hook-text text-hook">{hook[1]}</div>
        </div>
      )}
    </div>
  );
};
