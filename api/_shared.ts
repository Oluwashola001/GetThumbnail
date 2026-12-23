/** Server-only helpers. The underscore stops Vercel exposing this file as a route. */

/** An error whose message is safe to show to visitors. */
export class PublicError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Reads a setting, forgiving stray spaces, quotes or a pasted "NAME=" / "Bearer " prefix. */
export function readSetting(name: string, format: RegExp): string {
  const value = (process.env[name] ?? '')
    .replace(/[\s\u200B-\u200D\uFEFF]+/g, ' ')
    .trim()
    .replace(new RegExp(`^${name}\\s*=\\s*`), '')
    .replace(/^["']|["']$/g, '')
    .replace(/^Bearer /i, '')
    .trim();
  if (!value) {
    console.error(`${name} is not set`);
    throw new PublicError(503, 'Image generation is not set up yet. Please try again later.');
  }
  if (!format.test(value)) {
    // Describe the problem without ever printing the value.
    console.error(`${name} has an unexpected format (${value.length} characters)`);
    throw new PublicError(503, `Image generation is not set up correctly: ${name} is not in the expected format.`);
  }
  return value;
}

/** Runs a Workers AI model and returns its `result`. FormData is sent as multipart, anything else as JSON. */
export async function runModel(model: string, input: FormData | object): Promise<any> {
  const accountId = readSetting('CLOUDFLARE_ACCOUNT_ID', /^[0-9a-f]{32}$/i);
  const token = readSetting('CLOUDFLARE_API_TOKEN', /^[\w-]{20,}$/);

  const isForm = input instanceof FormData;
  const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${model}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      ...(isForm ? {} : { 'Content-Type': 'application/json' }),
    },
    body: isForm ? input : JSON.stringify(input),
    signal: AbortSignal.timeout(50_000),
  });

  const text = await response.text();
  let body: any;
  try {
    body = JSON.parse(text);
  } catch {
    body = undefined;
  }

  if (!response.ok || !body || body.success === false) {
    console.error(`Workers AI ${model} failed (${response.status}): ${text.slice(0, 500)}`);
    if (/daily free allocation|neurons/i.test(text)) {
      throw new PublicError(429, "Today's free generation limit has been reached. Please come back tomorrow.");
    }
    if (response.status === 429) {
      throw new PublicError(429, 'The image service is busy. Please wait a minute and try again.');
    }
    if (response.status === 401 || response.status === 403) {
      throw new PublicError(503, 'Image generation is not set up correctly: Cloudflare rejected the API token or account ID.');
    }
    throw new PublicError(502, 'The image service returned an error. Please try again.');
  }
  return body.result;
}

const HOUR = 60 * 60 * 1000;
const hits = new Map<string, number[]>();

/**
 * Best-effort limit per visitor. The counts live in this server instance's memory,
 * so they reset on cold starts. The hard stop is Cloudflare's daily allowance or OpenAI's spend limit.
 */
function checkRateLimit(route: string, request: Request, perHour: number) {
  const ip = request.headers.get('x-real-ip') ?? 'unknown';
  const key = `${route}:${ip}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((time) => now - time < HOUR);
  if (recent.length >= perHour) {
    throw new PublicError(429, 'You have reached the hourly limit. Please try again later.');
  }
  if (hits.size > 5000) hits.clear();
  hits.set(key, [...recent, now]);
}

/** Wraps a route: blocks other websites, rate limits, parses JSON and formats errors. */
export function jsonRoute(name: string, perHour: number, handler: (body: any) => Promise<object>) {
  return async (request: Request): Promise<Response> => {
    try {
      const origin = request.headers.get('origin');
      const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
      if (origin && host && new URL(origin).host !== host) {
        throw new PublicError(403, 'Requests from other websites are not allowed.');
      }
      const body = await request.json().catch(() => null);
      if (!body || typeof body !== 'object') throw new PublicError(400, 'Invalid request.');
      checkRateLimit(name, request, perHour);
      return Response.json(await handler(body));
    } catch (error) {
      if (error instanceof PublicError) {
        return Response.json({ error: error.message }, { status: error.status });
      }
      console.error(`${name} failed`, error);
      const timedOut = error instanceof Error && error.name === 'TimeoutError';
      return Response.json(
        { error: timedOut ? 'The image service took too long. Please try again.' : 'Something went wrong. Please try again.' },
        { status: timedOut ? 504 : 500 },
      );
    }
  };
}

/** Accepts base64 image data up to about 750 KB; the browser shrinks images well below that. */
export function isImageData(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length < 1_000_000 && /^[A-Za-z0-9+/]+=*$/.test(value);
}
