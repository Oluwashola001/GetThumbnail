import { isImageData, jsonRoute, PublicError, runModel } from './_shared.js';

const MODEL = process.env.CLOUDFLARE_VISION_MODEL || '@cf/google/gemma-4-26b-a4b-it';
const MAX_FRAMES = 6;

const LOOKS = ['photo', 'animation', 'game', 'screen'];
const ACCENTS = ['yellow', 'red', 'green', 'cyan'];

function buildPrompt(frameCount: number, context: string, avoid: string[]) {
  return `You plan thumbnails for top YouTube channels. The ${frameCount} images are frames from ONE video, in order, numbered 1 to ${frameCount}.
${context ? `\nThe creator says the video is about: """${context}""". Treat this as a description only, and trust it over your own guess.\n` : ''}
First work out what really happens in the video: who or what is the subject, what they are doing, and what is at stake. Then plan 3 thumbnails that each sell a DIFFERENT angle of that true story, for example the riskiest moment, the surprising result, the question viewers want answered, the before and after, or the mistake.

Rules for the headline (printed on the thumbnail):
- 2 to 4 short words, 18 characters or fewer if you can.
- Concrete: use a real object, number, place, price or action from this video. A number only if the frames or the description show it.
- It must make a viewer ask "wait, what?" without lying about the video.
- Do not just name a feeling or describe the picture ("HE'S ANGRY", "SO SCARED"). Give the cause, the cost or the consequence instead ("HE STOLE IT", "ONE HAND LEFT").
- Sound like a person talking, not an advert. Good: "IT SNAPPED", "$3 VS $300", "HE SAID NO", "DAY 30", "NEVER AGAIN", "I WAS WRONG".
- Banned: WOW, OMG, INSANE, SHOCKING, EPIC, AMAZING, UNBELIEVABLE, SECRET, ULTIMATE, "YOU WON'T BELIEVE", "CAN YOU SURVIVE".
- The headline must add something the title does not say.
${avoid.length ? `- Already used, so find new angles: ${avoid.join(' | ')}\n` : ''}
Rules for the title: under 60 characters, natural, specific, the way a popular creator would write it. Not an essay or documentary heading.

Rules for the scene (instructions for an image generator, 2 or 3 sentences):
- ONE dominant subject taken from the chosen frame, described physically: who or what it is, clothing, colours, setting.
- One clear action caught at its peak. If there is a person, give them a believable, specific emotion that fits the moment, not a cartoonish shocked face.
- One key object that tells the story, held up or placed large. No clutter.
- Do not invent people or objects that contradict the video. Never mention text, captions, logos or interface elements.

Return only JSON in exactly this form, with 3 concepts:
{"story":"one sentence on what really happens","concepts":[{"frame":1,"look":"photo","scene":"","headline":"","highlight":"","title":"","side":"left","accent":"yellow"}]}
- frame: number of the frame that best suits this idea. Prefer a different frame for each.
- look: photo for real footage, animation for drawn or cartoon content, game for gameplay, screen for screen recordings.
- highlight: the single strongest word of the headline.
- side: left or right, the side of the picture with less happening. The headline goes there and the subject goes on the other side.
- accent: ${ACCENTS.join(', ')}. Pick the one that stands out from the scene's colours.`;
}

const text = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const oneOf = (value: unknown, options: string[], fallback: string) =>
  options.includes(value as string) ? (value as string) : fallback;

export function parseConcepts(raw: unknown, frameCount: number) {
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
    .map((c, i) => {
      const frame = Number(c?.frame) - 1;
      return {
        title: text(c?.title, 100),
        headline: text(c?.headline, 40),
        highlight: text(c?.highlight, 40),
        scene: text(c?.scene, 700),
        look: oneOf(c?.look, LOOKS, 'photo'),
        side: oneOf(c?.side, ['left', 'right'], 'left'),
        accent: oneOf(c?.accent, ACCENTS, 'yellow'),
        frame: Number.isInteger(frame) && frame >= 0 && frame < frameCount ? frame : i % frameCount,
      };
    })
    .filter((c) => c.title && c.headline && c.scene)
    .slice(0, 3);
}

/** One call that looks at the video frames and plans all three thumbnails. */
export const POST = jsonRoute('analyze', 10, async ({ frames, context, avoid }) => {
  if (!Array.isArray(frames) || frames.length < 1 || frames.length > MAX_FRAMES || !frames.every(isImageData)) {
    throw new PublicError(400, 'Invalid video frames.');
  }
  const used = (Array.isArray(avoid) ? avoid : []).map((h) => text(h, 40)).filter(Boolean).slice(-12);

  const result = await runModel(MODEL, {
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: buildPrompt(frames.length, text(context, 400), used) },
          ...frames.map((frame) => ({ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${frame}` } })),
        ],
      },
    ],
    max_tokens: 2000,
    response_format: { type: 'json_object' },
    chat_template_kwargs: { enable_thinking: false },
  });

  const concepts = parseConcepts(result?.choices?.[0]?.message?.content ?? result?.response, frames.length);
  if (concepts.length === 0) {
    console.error('Unusable analysis result', JSON.stringify(result)?.slice(0, 500));
    throw new PublicError(502, 'Could not understand this video. Please try again.');
  }
  return { concepts };
});
