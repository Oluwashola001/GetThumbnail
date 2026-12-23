import { callOpenAI, useOpenAI } from './_openai.js';
import { isImageData, jsonRoute, PublicError, runModel } from './_shared.js';

const MODEL = process.env.CLOUDFLARE_IMAGE_MODEL || '@cf/black-forest-labs/flux-2-klein-4b';
const OPENAI_MODEL = process.env.OPENAI_IMAGE_MODEL || 'gpt-image-2.6-sunburst';
const OPENAI_QUALITY = process.env.OPENAI_IMAGE_QUALITY || 'high';

const LOOKS: Record<string, string> = {
  photo:
    'Professional YouTube thumbnail photograph: real person or object, natural skin texture, true-to-life proportions, sharp focus, light that suits the scene, clear separation between subject and background, rich colour, strong contrast.',
  illustration:
    'Bold modern cartoon for a YouTube thumbnail: thick clean black outlines, flat bright colours with simple shading, instantly readable shapes and expressions, clean vector finish.',
  animation:
    'Polished illustration in the same drawing style, characters and colours as image 1, with clean shapes, bold lighting and strong contrast. Do not turn it into a photograph.',
  game: 'Cinematic in-game render in the same art style, characters and world as image 1, with dramatic lighting and strong contrast. No interface or HUD.',
};

const toBlob = (base64: string) => new Blob([Buffer.from(base64, 'base64')], { type: 'image/jpeg' });

async function paintWithOpenAI(prompt: string, size: string, references: string[]): Promise<string> {
  // JPEG keeps the reply under Vercel's 4.5 MB limit.
  const settings = {
    model: OPENAI_MODEL,
    prompt,
    size,
    quality: OPENAI_QUALITY,
    output_format: 'jpeg',
    output_compression: '92',
  };
  let result: any;
  if (references.length) {
    const form = new FormData();
    Object.entries(settings).forEach(([name, value]) => form.append(name, value));
    references.forEach((image, i) => form.append('image[]', toBlob(image), `image${i + 1}.jpg`));
    result = await callOpenAI('images/edits', form, 280_000);
  } else {
    result = await callOpenAI('images/generations', { ...settings, output_compression: 92 }, 280_000);
  }
  // Token counts only, so real costs can be checked in the Vercel logs.
  console.log('OpenAI image usage', JSON.stringify(result.usage));
  const image = result.data?.[0]?.b64_json;
  if (typeof image !== 'string' || !image) {
    throw new PublicError(502, 'The image service returned no image. Please try again.');
  }
  return image;
}

/** Paints one 16:9 picture, or one panel of a comparison. Words are added later, in the browser. */
export const POST = jsonRoute('image', 30, async ({ scene, look, layout, side, frame, referenceImage, previousPanel }) => {
  if (typeof scene !== 'string' || !scene.trim() || scene.length > 900) {
    throw new PublicError(400, 'Invalid scene.');
  }
  if ([frame, referenceImage, previousPanel].some((image) => image !== undefined && !isImageData(image))) {
    throw new PublicError(400, 'Invalid image.');
  }
  const panel = layout === 'versus';
  const textSide = side === 'right' ? 'right' : 'left';
  const subjectSide = textSide === 'right' ? 'left' : 'right';
  const composition =
    {
      versus:
        'Composition: one subject centred and close up in a portrait frame, face or key object in the upper half.',
      banner:
        'Composition: wide 16:9 frame, the subject large and centred in the upper two thirds. The bottom quarter is simple and low in detail.',
      poster:
        'Composition: wide 16:9 frame, the subject large and centred in the lower two thirds, its top edge below the upper third. The upper third is a simple, uncluttered part of the same setting.',
      moment: `Composition: wide cinematic 16:9 shot that fills the frame, strong depth and dramatic light, the action slightly to the ${subjectSide}. The lower ${textSide} corner is calm and low in detail.`,
    }[layout as string] ??
    `Composition: wide 16:9 frame, the subject large and close up on the ${subjectSide} half, readable at a tiny size. The ${textSide} half is a simple, uncluttered part of the same setting, with no person, face or object in it.`;
  const references: string[] = [];
  if (frame) references.push(frame);
  if (referenceImage) references.push(referenceImage);
  if (previousPanel) references.push(previousPanel);

  const prompt = [
    scene.trim(),
    Object.hasOwn(LOOKS, look) ? LOOKS[look] : LOOKS.photo,
    composition,
    frame ? 'Image 1 is a frame from the video: keep the same subject, clothing, setting and key objects.' : '',
    referenceImage
      ? `Image ${frame ? 2 : 1} shows the main person or object: make them the subject, with the same face, hair and features.`
      : '',
    previousPanel
      ? `Image ${references.length} is the matching picture for a before-and-after pair: show exactly the same person or object, same face, hair, age and clothes, but follow the new expression, props and background described above.`
      : '',
    'All packaging, clothing and objects are plain and unbranded. The picture contains no text, letters, numbers, captions, logos, borders or watermarks. Any screen in it is blank or turned away.',
  ]
    .filter(Boolean)
    .join(' ');

  if (useOpenAI()) return { image: await paintWithOpenAI(prompt, panel ? '768x864' : '1536x864', references) };

  const form = new FormData();
  form.append('prompt', prompt);
  form.append('width', panel ? '640' : '1280');
  form.append('height', '720');
  references.forEach((image, i) => form.append(`input_image_${i}`, toBlob(image), `image${i}.jpg`));

  const result = await runModel(MODEL, form);
  if (typeof result?.image !== 'string' || !result.image) {
    throw new PublicError(502, 'The image service returned no image. Please try again.');
  }
  return { image: result.image };
});
