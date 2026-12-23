import { PublicError, readSetting } from './_shared.js';

/** Adding OPENAI_API_KEY switches the site to OpenAI. Removing it goes back to Cloudflare. */
export const useOpenAI = () => Boolean(process.env.OPENAI_API_KEY?.trim());

/** Calls the OpenAI API. FormData is sent as multipart, anything else as JSON. */
export async function callOpenAI(path: string, input: FormData | object, timeoutMs: number): Promise<any> {
  const key = readSetting('OPENAI_API_KEY', /^sk-[\w-]{20,}$/);
  const isForm = input instanceof FormData;
  const response = await fetch(`https://api.openai.com/v1/${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, ...(isForm ? {} : { 'Content-Type': 'application/json' }) },
    body: isForm ? input : JSON.stringify(input),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const body: any = await response.json().catch(() => null);
  if (response.ok && body) return body;

  const code = String(body?.error?.code ?? '');
  // OpenAI repeats part of a wrong key in its message, so log only the code for those.
  const detail = response.status === 401 ? '' : String(body?.error?.message ?? '').slice(0, 400);
  console.error(`OpenAI ${path} failed (${response.status}) ${code} ${detail}`);
  if (/insufficient_quota|billing|spend_limit/i.test(code)) {
    throw new PublicError(429, 'The image budget has been used up. Please come back later.');
  }
  if (/moderation|content_policy/i.test(code)) {
    throw new PublicError(422, 'The image service refused this idea. Try again, or describe your video differently.');
  }
  if (response.status === 401) {
    throw new PublicError(503, 'Image generation is not set up correctly: OpenAI rejected the API key.');
  }
  if (response.status === 403) {
    throw new PublicError(
      503,
      /verif/i.test(detail)
        ? 'Image generation is not set up correctly: OpenAI needs the organization to be verified first.'
        : 'Image generation is not set up correctly: this OpenAI key is not allowed to use the model.',
    );
  }
  if (response.status === 429) {
    throw new PublicError(429, 'The image service is busy. Please wait a minute and try again.');
  }
  throw new PublicError(502, 'The image service returned an error. Please try again.');
}
