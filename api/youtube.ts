import { jsonRoute, PublicError } from './_shared.js';

/** Accepts watch, share, Shorts, live and embed links. Returns null for anything else. */
export function parseVideoId(input: unknown): string | null {
  if (typeof input !== 'string' || input.length > 500) return null;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(input.trim()) ? input.trim() : `https://${input.trim()}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|music)\./, '');
  const path = url.pathname.split('/').filter(Boolean);
  let id: string | null | undefined;
  if (host === 'youtu.be') id = path[0];
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = ['shorts', 'live', 'embed', 'v'].includes(path[0]) ? path[1] : url.searchParams.get('v');
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

const get = (url: string) => fetch(url, { signal: AbortSignal.timeout(10_000) }).catch(() => null);

/** YouTube publishes three stills from every video, taken at about 25%, 50% and 75%. */
async function getStill(id: string, n: number): Promise<string | null> {
  const response = await get(`https://i.ytimg.com/vi/${id}/hq${n}.jpg`);
  if (!response?.ok) return null;
  return Buffer.from(await response.arrayBuffer()).toString('base64');
}

async function getTitle(id: string): Promise<string> {
  const watchUrl = encodeURIComponent(`https://www.youtube.com/watch?v=${id}`);
  const response = await get(`https://www.youtube.com/oembed?format=json&url=${watchUrl}`);
  const data: any = response?.ok ? await response.json().catch(() => null) : null;
  return typeof data?.title === 'string' ? data.title : '';
}

/** Looks up public stills and the title. The video itself is never downloaded. */
export const POST = jsonRoute('youtube', 20, async ({ url }) => {
  const id = parseVideoId(url);
  if (!id) throw new PublicError(400, 'That does not look like a YouTube video link.');

  const [title, ...stills] = await Promise.all([getTitle(id), getStill(id, 1), getStill(id, 2), getStill(id, 3)]);
  const frames = stills.filter((still) => still !== null);
  if (frames.length === 0) {
    throw new PublicError(404, 'Could not find that video. It may be private or still processing.');
  }
  return { title, frames };
});
