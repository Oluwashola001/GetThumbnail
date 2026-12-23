export type Side = 'left' | 'right';
export type Accent = 'yellow' | 'red' | 'green' | 'cyan';
/** How the headline is drawn: outlined, on solid blocks, or plain with a soft shadow. */
export type TextStyle = 'bold' | 'block' | 'clean';

/**
 * side: headline beside the subject. banner: headline across the bottom. poster: headline across the top.
 * moment: full cinematic picture with small words in a corner. versus: two labelled panels.
 */
export type Layout = 'side' | 'banner' | 'poster' | 'moment' | 'versus';

/** One thumbnail idea, written by the vision model after looking at the video. */
export interface ThumbnailConcept {
  layout: Layout;
  lettering: TextStyle;
  /** Exactly two for "versus", empty otherwise. */
  panels: { scene: string; label: string }[];
  /** False when the frames would only drag the picture down, such as slides or a talking head. */
  useFrame: boolean;
  title: string;
  /** Up to 4 words drawn over the image in code. */
  headline: string;
  /** The word of the headline to colour. */
  highlight: string;
  /** What the image model should paint. */
  scene: string;
  look: 'photo' | 'illustration' | 'animation' | 'game';
  /** Which side of the picture is kept clear for the headline. */
  side: Side;
  accent: Accent;
  /** Index of the video frame this idea is based on. */
  frame: number;
}

export interface ThumbnailResult extends Pick<ThumbnailConcept, 'title' | 'headline' | 'highlight' | 'side' | 'accent' | 'layout'> {
  id: string;
  /** One picture, or two for a comparison. No lettering, so text can change without using AI again. */
  images: HTMLImageElement[];
  /** Labels above the two panels of a comparison. */
  labels: string[];
  style: TextStyle;
}

export type Corner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export interface Watermark {
  enabled: boolean;
  text: string;
  /** Logo as a data URL. Shown instead of the text when set. */
  logo: string | null;
  corner: Corner;
  /** Percent. */
  opacity: number;
}
