import React from 'react';
import { ImagePlus, X } from 'lucide-react';
import { logoToDataUrl } from '../services/thumbnailService';
import type { Corner, Watermark } from '../types';

const CORNERS: [Corner, string][] = [
  ['top-left', 'Top left'],
  ['top-right', 'Top right'],
  ['bottom-left', 'Bottom left'],
  ['bottom-right', 'Bottom right'],
];

interface WatermarkPanelProps {
  value: Watermark;
  onChange: (value: Watermark) => void;
  onError: (message: string) => void;
}

export const WatermarkPanel: React.FC<WatermarkPanelProps> = ({ value, onChange, onError }) => {
  const set = (change: Partial<Watermark>) => onChange({ ...value, ...change });

  const pickLogo = async (file?: File) => {
    if (!file) return;
    try {
      set({ logo: await logoToDataUrl(file) });
    } catch (error) {
      onError((error as Error).message);
    }
  };

  return (
    <div className="rounded-2xl border border-neutral-700 p-5">
      <label className="flex cursor-pointer items-center justify-between gap-4">
        <span>
          <span className="block font-semibold">Watermark (optional)</span>
          <span className="block text-sm text-neutral-400">Your name or logo on every thumbnail</span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={value.enabled}
          onChange={(e) => set({ enabled: e.target.checked })}
          className="relative h-7 w-12 shrink-0 cursor-pointer appearance-none rounded-full bg-neutral-700 transition-colors before:absolute before:left-1 before:top-1 before:size-5 before:rounded-full before:bg-white before:transition-transform checked:bg-brand checked:before:translate-x-5"
        />
      </label>

      {value.enabled && (
        <div className="mt-5 space-y-4">
          {value.logo ? (
            <div className="flex items-center gap-3 rounded-xl border border-neutral-700 p-3">
              <img src={value.logo} alt="Your logo" className="h-10 max-w-32 object-contain" />
              <button
                onClick={() => set({ logo: null })}
                aria-label="Remove logo"
                className="ml-auto rounded-lg p-2 text-neutral-400 hover:bg-neutral-800 hover:text-white"
              >
                <X className="size-5" />
              </button>
            </div>
          ) : (
            <>
              <input
                value={value.text}
                onChange={(e) => set({ text: e.target.value })}
                maxLength={40}
                aria-label="Watermark text"
                placeholder="@yourchannel"
                className="field"
              />
              <label className="drop flex cursor-pointer items-center gap-2 rounded-lg text-sm font-semibold text-neutral-300 hover:text-white">
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    pickLogo(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                <ImagePlus className="size-4" aria-hidden="true" /> Use a logo instead
              </label>
            </>
          )}
          <div role="group" aria-label="Watermark position" className="grid grid-cols-2 gap-1 rounded-xl border border-neutral-700 p-1">
            {CORNERS.map(([corner, label]) => (
              <button key={corner} aria-pressed={value.corner === corner} onClick={() => set({ corner })} className="segment">
                {label}
              </button>
            ))}
          </div>
          <label className="block text-sm text-neutral-400">
            Strength: {value.opacity}%
            <input
              type="range"
              min={20}
              max={100}
              step={5}
              value={value.opacity}
              onChange={(e) => set({ opacity: Number(e.target.value) })}
              className="mt-2 w-full accent-brand"
            />
          </label>
        </div>
      )}
    </div>
  );
};
