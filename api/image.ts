import { isImageData, jsonRoute, PublicError, runModel } from './_shared.js';

const MODEL = process.env.CLOUDFLARE_IMAGE_MODEL || '@cf/black-forest-labs/flux-2-klein-4b';

const LOOKS: Record<string, string> = {
  photo:
    'Real photograph shot on a full-frame camera with a 35mm lens at f/2: natural skin texture and pores, true-to-life proportions, believable light. Bright key light on the subject, rim light separating it from the background, rich but natural colour.',
  animation:
    'Polished illustration in the same drawing style, characters and colours as image 1, with clean shapes, bold lighting and strong contrast. Do not turn it into a photograph.',
  game: 'Cinematic in-game render in the same art style, characters and world as image 1, with dramatic lighting and strong contrast. No interface or HUD.',
  screen:
    'Clean, modern product-style photograph that represents the topic with one real, physical object, bright studio light and a simple coloured background. No user interface.',
};

const toBlob = (base64: string) => new Blob([Buffer.from(base64, 'base64')], { type: 'image/jpeg' });

/** Paints one 16:9 image. The headline is added later, in the browser. */
export const POST = jsonRoute('image', 30, async ({ scene, look, side, frame, referenceImage }) => {
  if (typeof scene !== 'string' || !scene.trim() || scene.length > 700) {
    throw new PublicError(400, 'Invalid scene.');
  }
  if (!isImageData(frame) || (referenceImage !== undefined && !isImageData(referenceImage))) {
    throw new PublicError(400, 'Invalid image.');
  }
  const textSide = side === 'right' ? 'right' : 'left';
  const subjectSide = textSide === 'right' ? 'left' : 'right';

  const form = new FormData();
  form.append(
    'prompt',
    [
      scene.trim(),
      `Composition: the subject is large and close, filling the ${subjectSide} half of a wide 16:9 frame, sharp and instantly readable at a tiny size. The ${textSide} half is plain, darker, softly blurred background with no person, face, character or object in it.`,
      'Image 1 is a frame from the video: keep the same subject, clothing, setting and key objects.',
      referenceImage
        ? 'Image 2 shows the main person or object: make them the subject, with exactly the same face, hair and features.'
        : '',
      (Object.hasOwn(LOOKS, look) ? LOOKS[look] : LOOKS.photo),
      'The picture contains no text, letters, captions, logos, borders or watermarks.',
    ]
      .filter(Boolean)
      .join(' '),
  );
  form.append('width', '1280');
  form.append('height', '720');
  form.append('input_image_0', toBlob(frame), 'frame.jpg');
  if (referenceImage) form.append('input_image_1', toBlob(referenceImage), 'reference.jpg');

  const result = await runModel(MODEL, form);
  if (typeof result?.image !== 'string' || !result.image) {
    throw new PublicError(502, 'The image service returned no image. Please try again.');
  }
  return { image: result.image };
});
