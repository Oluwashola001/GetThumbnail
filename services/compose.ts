import type { Accent, ThumbnailResult, Watermark } from '../types';

export const WIDTH = 1280;
export const HEIGHT = 720;

const MARGIN = 56;
/** The most room a headline may take in each layout; the picture keeps the rest. */
const TEXT_ROOM = {
  side: { width: WIDTH * 0.52, height: HEIGHT * 0.66 },
  banner: { width: WIDTH - MARGIN * 2, height: HEIGHT * 0.24 },
  poster: { width: WIDTH - MARGIN * 2, height: HEIGHT * 0.3 },
  moment: { width: WIDTH * 0.42, height: HEIGHT * 0.26 },
};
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
  if (result.layout === 'versus') return;
  const room = TEXT_ROOM[result.layout];
  const centred = result.layout === 'banner' || result.layout === 'poster';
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
    room.width / (1 + padding),
    Math.min(room.height, HEIGHT - topInset - bottomInset) / (1 + padding),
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
  const left = centred ? (WIDTH - blockWidth) / 2 : right ? WIDTH - MARGIN - blockWidth : MARGIN;
  const lastBaseline =
    result.layout === 'poster'
      ? topInset + pad + size * 0.76 + (lines.length - 1) * lineGap
      : HEIGHT - bottomInset - pad - size * 0.04;

  if (result.style === 'block') {
    // A slight tilt around the block's own centre.
    const cx = left + blockWidth / 2;
    const cy = lastBaseline - (lines.length * lineGap) / 2;
    ctx.translate(cx, cy);
    ctx.rotate((centred ? -1 : right ? 2 : -2) * (Math.PI / 180));
    ctx.translate(-cx, -cy);
  }

  let index = 0;
  lines.forEach((line, row) => {
    const baseline = lastBaseline - (lines.length - 1 - row) * lineGap;
    const lineLeft = centred ? left + (blockWidth - pad * 2 - lineWidths[row]) / 2 : left;
    const lineHighlighted = line.some((_, i) => highlighted[index + i]);

    if (result.style === 'block') {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 8;
      ctx.fillStyle = lineHighlighted ? accent.fill : '#FFFFFF';
      ctx.fillRect(lineLeft, baseline - size * 0.76 - pad, lineWidths[row] + pad * 2, size * 0.8 + pad * 2);
      ctx.restore();
    }

    let x = lineLeft + pad;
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

const PANEL_TOP = 62;
const PANEL_MARGIN = 26;

/** Fills a rectangle with the picture, cropping what does not fit. */
function drawCover(ctx: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const sw = w / scale;
  const sh = h / scale;
  ctx.drawImage(image, (image.naturalWidth - sw) / 2, (image.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
}

/** Two framed pictures side by side, the worse one labelled in red and the better one in green. */
function drawPanels(ctx: CanvasRenderingContext2D, result: ThumbnailResult) {
  ctx.fillStyle = '#F3F4F6';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const width = (WIDTH - PANEL_MARGIN * 3) / 2;
  const height = HEIGHT - PANEL_TOP - PANEL_MARGIN;

  result.images.forEach((image, i) => {
    const x = PANEL_MARGIN + i * (width + PANEL_MARGIN);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, PANEL_TOP, width, height, 28);
    ctx.clip();
    drawCover(ctx, image, x, PANEL_TOP, width, height);
    ctx.restore();
    ctx.beginPath();
    ctx.roundRect(x, PANEL_TOP, width, height, 28);
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#111111';
    ctx.stroke();

    const label = result.labels[i]?.trim().toUpperCase();
    if (!label) return;
    ctx.font = font(100);
    const size = Math.min(88, ((width - 100) / ctx.measureText(label).width) * 100);
    ctx.font = font(size);
    const badgeWidth = ctx.measureText(label).width + 56;
    const badgeX = x + (width - badgeWidth) / 2;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = i === 0 ? '#F01E1E' : '#1FD655';
    ctx.beginPath();
    ctx.roundRect(badgeX, 14, badgeWidth, 108, 20);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = i === 0 ? '#FFFFFF' : '#000000';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(label, badgeX + 28, 68 + size * 0.36);
  });
}

/** The headline of a comparison: big, tilted, across the gap and below the faces. */
function drawCentreWord(ctx: CanvasRenderingContext2D, result: ThumbnailResult) {
  const words = result.headline.toUpperCase().split(/\s+/).filter(Boolean).slice(0, 8);
  if (words.length === 0) return;
  const accent = ACCENTS[result.accent];
  const { lines, size } = fitHeadline(ctx, words, 560, 215);
  ctx.save();
  ctx.font = font(size);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.translate(WIDTH / 2, HEIGHT * 0.81);
  ctx.rotate(-4 * (Math.PI / 180));
  lines.forEach((line, row) => {
    const label = line.join(' ');
    const y = (row - (lines.length - 1) / 2) * size * LINE_HEIGHT + size * 0.36;
    if (result.style === 'block') {
      const width = ctx.measureText(label).width + size * 0.3;
      ctx.fillStyle = accent.fill;
      ctx.fillRect(-width / 2, y - size * 0.86, width, size * LINE_HEIGHT + 1);
      ctx.fillStyle = accent.on;
    } else {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = size * 0.12;
      ctx.shadowOffsetY = size * 0.05;
      ctx.lineWidth = size * (result.style === 'bold' ? 0.22 : 0.1);
      ctx.strokeStyle = '#000000';
      ctx.strokeText(label, 0, y);
      ctx.restore();
      ctx.fillStyle = accent.fill;
    }
    ctx.fillText(label, 0, y);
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

  const versus = result.layout === 'versus';
  if (versus) drawPanels(ctx, result);
  else drawCover(ctx, result.images[0], 0, 0, WIDTH, HEIGHT);

  // Outlined and boxed words stand out by themselves; only plain ones need help.
  if (!versus && result.style === 'clean' && result.headline.trim()) {
    const right = result.side === 'right';
    const shade = {
      side: () => ctx.createLinearGradient(right ? WIDTH : 0, 0, right ? WIDTH * 0.35 : WIDTH * 0.65, 0),
      banner: () => ctx.createLinearGradient(0, HEIGHT, 0, HEIGHT * 0.5),
      poster: () => ctx.createLinearGradient(0, 0, 0, HEIGHT * 0.5),
      moment: () => ctx.createRadialGradient(right ? WIDTH : 0, HEIGHT, 0, right ? WIDTH : 0, HEIGHT, WIDTH * 0.6),
    }[result.layout as keyof typeof TEXT_ROOM]();
    shade.addColorStop(0, 'rgba(0,0,0,0.7)');
    shade.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  const mark = measureWatermark(ctx, watermark, logo);
  const [markRow, markSide] = watermark.corner.split('-');
  const markBottomInset = markSide === 'right' ? TIMESTAMP_HEIGHT + 16 : 36;

  // Keep the headline clear of the timestamp and of a watermark on the same side.
  const fullWidth = result.layout === 'banner' || result.layout === 'poster';
  let bottomInset = result.side === 'right' || result.layout === 'banner' ? TIMESTAMP_HEIGHT + 12 : MARGIN;
  let topInset = MARGIN;
  if (mark && (fullWidth || markSide === result.side)) {
    if (markRow === 'bottom') bottomInset = markBottomInset + mark.height + 28;
    else topInset = 36 + mark.height + 28;
  }
  if (versus) {
    drawCentreWord(ctx, result);
  } else {
    drawHeadline(ctx, result, bottomInset, topInset);
  }

  if (mark) {
    const x = markSide === 'right' ? WIDTH - 40 - mark.width : 40;
    const y = markRow === 'bottom' ? HEIGHT - markBottomInset - mark.height : versus ? PANEL_TOP + 72 : 36;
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
