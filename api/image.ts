import { isImageData, jsonRoute, PublicError, runModel } from './_shared.js';

const MODEL = process.env.CLOUDFLARE_IMAGE_MODEL || '@cf/black-forest-labs/flux-2-klein-4b';

const toBlob = (base64: string) => new Blob([Buffer.from(base64, 'base64')], { type: 'image/jpeg' });

/** Paints one 16:9 image. The headline is added later, in the browser. */
export const POST = jsonRoute('image', 30, async ({ scene, frame, referenceImage }) => {
  if (typeof scene !== 'string' || !scene.trim() || scene.length > 600) {
    throw new PublicError(400, 'Invalid scene.');
  }
  if (!isImageData(frame) || (referenceImage !== undefined && !isImageData(referenceImage))) {
    throw new PublicError(400, 'Invalid image.');
  }

  const form = new FormData();
  form.append(
    'prompt',
    [
      `YouTube thumbnail photo. ${scene.trim()}`,
      'Image 1 is a frame from the video: keep its subject, setting and key objects recognisable.',
      referenceImage ? 'Image 2 shows the main subject: use that exact person or object, with the same face and features.' : '',
      'Large close-up subject, dramatic lighting, vibrant high-contrast colours, softly blurred background, photorealistic, sharp detail.',
      'Leave the bottom third uncluttered. No text, letters, logos or watermarks.',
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
