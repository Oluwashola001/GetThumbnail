export type Side = 'left' | 'right';
export type Accent = 'yellow' | 'red' | 'green' | 'cyan';
/** How the headline is drawn: outlined, on solid blocks, or plain with a soft shadow. */
export type TextStyle = 'bold' | 'block' | 'clean';

/** One thumbnail idea, written by the vision model after looking at the video. */
export interface ThumbnailConcept {
  title: string;
  /** Up to 4 words drawn over the image in code. */
  headline: string;
  /** The word of the headline to colour. */
  highlight: string;
  /** What the image model should paint. */
  scene: string;
  look: 'photo' | 'animation' | 'game' | 'screen';
  /** Which side of the picture is kept clear for the headline. */
  side: Side;
  accent: Accent;
  /** Index of the video frame this idea is based on. */
  frame: number;
}

export interface ThumbnailResult extends Pick<ThumbnailConcept, 'title' | 'headline' | 'highlight' | 'side' | 'accent'> {
  id: string;
  /** The picture without any lettering, so text and watermark can change without using AI again. */
  image: HTMLImageElement;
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
