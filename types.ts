export interface ThumbnailResult {
  id: string;
  /** Finished 1280x720 JPEG as a data URL. */
  imageUrl: string;
  title: string;
}

/** One thumbnail idea, written by the vision model after looking at the video. */
export interface ThumbnailConcept {
  title: string;
  /** 2-4 words drawn over the image in code. */
  headline: string;
  /** What the image model should paint. */
  scene: string;
}

export enum AppState {
  LANDING = 'LANDING',
  STUDIO = 'STUDIO',
}