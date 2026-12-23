import { isImageData, jsonRoute, PublicError, runModel } from './_shared.js';

const MODEL = process.env.CLOUDFLARE_VISION_MODEL || '@cf/google/gemma-4-26b-a4b-it';

const PROMPT = `These are frames from one video, in order. Work out what the video is about, then plan 3 clearly different YouTube thumbnails for it.

Return only JSON: {"concepts":[{"title":"","headline":"","scene":""}]} with exactly 3 concepts.
- title: a catchy, honest YouTube title under 60 characters.
- headline: 2 to 4 words to print on the thumbnail, specific to this video, that open a question or raise the stakes. Use plain, punchy words and do not repeat the title. Never generic words such as WOW, OMG or INSANE.
- scene: 1 or 2 sentences describing the picture: main subject, action, background and mood. If a person is the subject, give them a strong facial expression that differs between concepts. Do not invent people for a video that has none. Do not mention any text or lettering.`;

const text = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

export function parseConcepts(raw: unknown) {
  let data: any = raw;
  if (typeof raw === 'string') {
    // Models sometimes wrap JSON in a code fence or a sentence.
    try {
      data = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
    } catch {
      data = null;
    }
  }
  const list: any[] = Array.isArray(data?.concepts) ? data.concepts : [];
  return list
    .map((c) => ({ title: text(c?.title, 100), headline: text(c?.headline, 40), scene: text(c?.scene, 600) }))
    .filter((c) => c.title && c.headline && c.scene)
    .slice(0, 3);
}

/** One call that looks at the video frames and plans all three thumbnails. */
export const POST = jsonRoute('analyze', 10, async ({ frames }) => {
  if (!Array.isArray(frames) || frames.length < 1 || frames.length > 3 || !frames.every(isImageData)) {
    throw new PublicError(400, 'Invalid video frames.');
  }

  const result = await runModel(MODEL, {
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: PROMPT },
          ...frames.map((frame) => ({ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${frame}` } })),
        ],
      },
    ],
    max_tokens: 1500,
    response_format: { type: 'json_object' },
    chat_template_kwargs: { enable_thinking: false },
  });

  const concepts = parseConcepts(result?.choices?.[0]?.message?.content ?? result?.response);
  if (concepts.length === 0) {
    console.error('Unusable analysis result', JSON.stringify(result)?.slice(0, 500));
    throw new PublicError(502, 'Could not understand this video. Please try again.');
  }
  return { concepts };
});
