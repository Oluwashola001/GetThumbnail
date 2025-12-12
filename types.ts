export interface ThumbnailResult {
  id: string;
  imageBase64: string;
  title: string;
  ctr: string;
}

export interface GenerationRequest {
  videoContext: string;
  referenceImageBase64?: string;
}

export enum AppState {
  LANDING = 'LANDING',
  STUDIO = 'STUDIO',
}