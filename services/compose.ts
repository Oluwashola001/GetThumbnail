import type { Accent, ThumbnailResult, Watermark } from '../types';

export const WIDTH = 1280;
export const HEIGHT = 720;

const MARGIN = 56;
/** The headline gets a little over half the width; the subject keeps the rest. */
const TEXT_WIDTH = WIDTH * 0.52;
const TEXT_HEIGHT = HEIGHT * 0.66;
const MAX_SIZE = 230;
const LINE_HEIGHT = 0.98;
/** YouTube covers the bottom right corner with the video length. */
const TIMESTAMP_HEIGHT = 64;

const ACCENTS: Record<Accent, { fill: string; on: string }> = {
  yellow: { fill: '#FFE600', on: '#000000' },
  red: { fill: '#FF1A1A', on: '#FFFFFF' },
  green: { fill: '#3DFF5A', on: '#000000' },
  cyan: { fill: '#2BE4FF', on: '#000000' },
};

const font = (size: number) => `900 condensed ${size}px 'Archivo Variable', 'Arial Black', sans-serif`;

export const loadHeadlineFont = () => document.fonts.load(font(100)).catch(() => undefined);

/** Tries every way to break the words into lines and keeps the one that allows the biggest letters. */
function fitHeadline(ctx: CanvasRenderingContext2D, words: string[], maxWidth: number, maxHeight: number) {
  ctx.font = font(100);
  let best = { lines: [words], size: 0 };
  for (let breaks = 0; breaks < 2 ** (words.length - 1); breaks++) {
    const lines = [[words[0]]];
    for (let i = 1; i < words.length; i++) {
      if (breaks & (1 << (i - 1))) lines.push([words[i]]);
      else lines[lines.length - 1].push(words[i]);
    }
    const widest = Math.max(...lines.map((line) => ctx.measureText(line.join(' ')).width));
    const size = Math.min(MAX_SIZE, (maxWidth / widest) * 100, maxHeight / (lines.length * LINE_HEIGHT));
    if (size > best.size) best = { lines, size };
  }
  return best;
}

const plain = (word: string) => word.toUpperCase().replace(/[^\p{L}\p{N}$€£%]/gu, '');

function drawHeadline(ctx: CanvasRenderingContext2D, result: ThumbnailResult, bottomInset: number, topInset: number) {
  const words = result.headline.toUpperCase().split(/\s+/).filter(Boolean).slice(0, 8);
  if (words.length === 0) return;
  const wanted = result.highlight.split(/\s+/).map(plain).filter(Boolean);
  const matches = words.map((word) => wanted.includes(plain(word)));
  // After an edit the highlighted word may be gone, so colour the last one instead.
  const highlighted = matches.includes(true) ? matches : words.map((_, i) => i === words.length - 1);

  const accent = ACCENTS[result.accent];
  const right = result.side === 'right';
  const padding = result.style === 'block' ? 0.14 : 0;
  const { lines, size } = fitHeadline(
    ctx,
    words,
    TEXT_WIDTH / (1 + padding),
    Math.min(TEXT_HEIGHT, HEIGHT - topInset - bottomInset) / (1 + padding),
  );

  ctx.save();
  ctx.font = font(size);
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  const pad = size * padding;
  const lineGap = size * LINE_HEIGHT + pad;
  const space = ctx.measureText(' ').width;
  const lineWidths = lines.map((line) => ctx.measureText(line.join(' ')).width);
  const blockWidth = Math.max(...lineWidths) + pad * 2;
  const left = right ? WIDTH - MARGIN - blockWidth : MARGIN;
  const lastBaseline = HEIGHT - bottomInset - pad - size * 0.04;

  if (result.style === 'block') {
    // A slight tilt around the block's own centre.
    const cx = left + blockWidth / 2;
    const cy = lastBaseline - (lines.length * lineGap) / 2;
    ctx.translate(cx, cy);
    ctx.rotate((right ? 2 : -2) * (Math.PI / 180));
    ctx.translate(-cx, -cy);
  }

  let index = 0;
  lines.forEach((line, row) => {
    const baseline = lastBaseline - (lines.length - 1 - row) * lineGap;
    const lineHighlighted = line.some((_, i) => highlighted[index + i]);

    if (result.style === 'block') {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 8;
      ctx.fillStyle = lineHighlighted ? accent.fill : '#FFFFFF';
      ctx.fillRect(left, baseline - size * 0.76 - pad, lineWidths[row] + pad * 2, size * 0.8 + pad * 2);
      ctx.restore();
    }

    let x = left + pad;
    line.forEach((word) => {
      if (result.style === 'block') {
        ctx.fillStyle = lineHighlighted ? accent.on : '#000000';
      } else {
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.75)';
        ctx.shadowBlur = size * (result.style === 'clean' ? 0.22 : 0.08);
        ctx.shadowOffsetY = size * 0.05;
        if (result.style === 'bold') {
          ctx.lineWidth = size * 0.17;
          ctx.strokeStyle = '#000000';
          ctx.strokeText(word, x, baseline);
        } else {
          ctx.fillText(word, x, baseline);
        }
        ctx.restore();
        ctx.fillStyle = highlighted[index] ? accent.fill : '#FFFFFF';
      }
      ctx.fillText(word, x, baseline);
      x += ctx.measureText(word).width + space;
      index += 1;
    });
  });
  ctx.restore();
}

/** Size of the watermark as drawn, or null when there is nothing to draw. */
function measureWatermark(ctx: CanvasRenderingContext2D, watermark: Watermark, logo: HTMLImageElement | null) {
  if (!watermark.enabled) return null;
  if (logo) {
    const scale = Math.min(220 / logo.naturalWidth, 96 / logo.naturalHeight);
    return { width: logo.naturalWidth * scale, height: logo.naturalHeight * scale };
  }
  if (!watermark.text.trim()) return null;
  ctx.font = "700 34px 'Inter Variable', Arial, sans-serif";
  return { width: Math.min(ctx.measureText(watermark.text.trim()).width, WIDTH * 0.45), height: 34 };
}

/** Draws the finished thumbnail: picture, shading, headline and watermark. */
export function drawThumbnail(
  canvas: HTMLCanvasElement,
  result: ThumbnailResult,
  watermark: Watermark,
  logo: HTMLImageElement | null,
) {
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d')!;

  const { image } = result;
  const scale = Math.max(WIDTH / image.naturalWidth, HEIGHT / image.naturalHeight);
  const w = image.naturalWidth * scale;
  const h = image.naturalHeight * scale;
  ctx.drawImage(image, (WIDTH - w) / 2, (HEIGHT - h) / 2, w, h);

  if (result.headline.trim()) {
    const right = result.side === 'right';
    const shade = ctx.createLinearGradient(right ? WIDTH : 0, 0, right ? WIDTH * 0.35 : WIDTH * 0.65, 0);
    shade.addColorStop(0, 'rgba(0,0,0,0.7)');
    shade.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  const mark = measureWatermark(ctx, watermark, logo);
  const [markRow, markSide] = watermark.corner.split('-');
  const markBottomInset = markSide === 'right' ? TIMESTAMP_HEIGHT + 16 : 36;

  // Keep the headline clear of the timestamp and of a watermark on the same side.
  let bottomInset = result.side === 'right' ? TIMESTAMP_HEIGHT + 28 : MARGIN;
  let topInset = MARGIN;
  if (mark && markSide === result.side) {
    if (markRow === 'bottom') bottomInset = markBottomInset + mark.height + 28;
    else topInset = 36 + mark.height + 28;
  }
  drawHeadline(ctx, result, bottomInset, topInset);

  if (mark) {
    const x = markSide === 'right' ? WIDTH - 40 - mark.width : 40;
    const y = markRow === 'bottom' ? HEIGHT - markBottomInset - mark.height : 36;
    ctx.save();
    ctx.globalAlpha = watermark.opacity / 100;
    if (logo) {
      ctx.drawImage(logo, x, y, mark.width, mark.height);
    } else {
      ctx.font = "700 34px 'Inter Variable', Arial, sans-serif";
      ctx.textBaseline = 'top';
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(watermark.text.trim(), x, y, mark.width);
    }
    ctx.restore();
  }
}

export const toJpeg = (canvas: HTMLCanvasElement): Promise<Blob> =>
  new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not save the image.'))), 'image/jpeg', 0.92);
  });
