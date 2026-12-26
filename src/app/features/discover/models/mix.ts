import { CatalogSong } from './catalog';

/** One entry on the visitor's disc: a store song, or a track from their own library. */
export type MixItem =
  | { readonly kind: 'apple'; readonly key: string; readonly song: CatalogSong }
  | {
      readonly kind: 'library';
      readonly key: string;
      readonly trackId: string;
      readonly title: string;
      readonly artist: string;
      readonly duration: number;
      /** The store song the visitor confirmed is this file. A shared link sends it in the file's place. */
      readonly match?: CatalogSong;
    };

export interface MixDetails {
  readonly name: string;
  readonly note: string;
  /** Key of the item whose artwork is the cover. */
  readonly cover: string;
}

export const itemTitle = (item: MixItem): string => (item.kind === 'apple' ? item.song.title : item.title);
export const itemArtist = (item: MixItem): string => (item.kind === 'apple' ? item.song.artist : item.artist);
export const itemDuration = (item: MixItem): number => (item.kind === 'apple' ? item.song.duration : item.duration);
export const songKey = (id: number): string => `apple:${id}`;
export const trackKey = (id: string): string => `lib:${id}`;
