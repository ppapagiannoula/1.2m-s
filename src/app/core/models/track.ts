export type TrackOrigin = 'sample' | 'file' | 'url';

/** A playable item. UI-independent so it can be saved, shared or produced by any provider. */
export interface Track {
  readonly id: string;
  readonly title: string;
  readonly artist: string;
  readonly album: string;
  /** Human-readable origin or licence, shown in the library table. */
  readonly source: string;
  /** Seconds. 0 until known. */
  readonly duration: number;
  readonly url: string;
  readonly origin: TrackOrigin;
  /** Bytes kept in the browser, for imported files. */
  readonly size?: number;
}
