import { isImageData, jsonRoute, PublicError, runModel } from './_shared.js';

const MODEL = process.env.CLOUDFLARE_IMAGE_MODEL || '@cf/black-forest-labs/flux-2-klein-4b';

const LOOKS: Record<string, string> = {
  photo:
    'Professional YouTube thumbnail photograph: real person or object, natural skin texture, true-to-life proportions, sharp focus, bright studio-quality key light, crisp rim light around the subject, saturated colour, high contrast.',
  illustration:
    'Bold modern cartoon for a YouTube thumbnail: thick clean black outlines, flat bright colours with simple shading, big expressive eyes and an exaggerated, instantly readable expression, clean vector finish.',
  animation:
    'Polished illustration in the same drawing style, characters and colours as image 1, with clean shapes, bold lighting and strong contrast. Do not turn it into a photograph.',
  game: 'Cinematic in-game render in the same art style, characters and world as image 1, with dramatic lighting and strong contrast. No interface or HUD.',
};

const toBlob = (base64: string) => new Blob([Buffer.from(base64, 'base64')], { type: 'image/jpeg' });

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
  const references: string[] = [];
  if (frame) references.push(frame);
  if (referenceImage) references.push(referenceImage);
  if (previousPanel) references.push(previousPanel);

  const form = new FormData();
  form.append(
    'prompt',
    [
      scene.trim(),
      Object.hasOwn(LOOKS, look) ? LOOKS[look] : LOOKS.photo,
      panel
        ? 'Composition: one subject centred and close up, from the chest up, head in the upper half, filling the portrait frame. Simple, vivid background.'
        : `Composition: the subject is large and close up on the ${subjectSide} half of a wide 16:9 frame, readable at a tiny size. The ${textSide} half is the same bright, vivid background, simple and uncluttered, with no person, face or object in it.`,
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
      .join(' '),
  );
  form.append('width', panel ? '640' : '1280');
  form.append('height', '720');
  references.forEach((image, i) => form.append(`input_image_${i}`, toBlob(image), `image${i}.jpg`));

  const result = await runModel(MODEL, form);
  if (typeof result?.image !== 'string' || !result.image) {
    throw new PublicError(502, 'The image service returned no image. Please try again.');
  }
  return { image: result.image };
});
