import { InjectionToken } from '@angular/core';

export interface CatalogSong {
  readonly id: number;
  readonly title: string;
  readonly artist: string;
  readonly album: string;
  /** Seconds of the full song; the preview is about 30. */
  readonly duration: number;
  readonly artworkUrl: string;
  /** null when the store offers no preview. */
  readonly previewUrl: string | null;
  readonly storeUrl: string;
}

export interface CatalogAlbum {
  readonly id: number;
  readonly title: string;
  readonly artist: string;
  readonly artworkUrl: string;
  readonly year: string;
  readonly songCount: number;
}

export interface CatalogArtist {
  readonly id: number;
  readonly name: string;
  readonly genre: string;
}

export type CatalogErrorKind = 'offline' | 'busy' | 'server';

export const CATALOG_MESSAGES: Record<CatalogErrorKind, string> = {
  offline: 'Apple Music could not be reached. Check your connection.',
  busy: 'Too many searches in a row. Wait a minute, then try again.',
  server: 'Apple Music did not answer properly. Try again.',
};

export class CatalogError extends Error {
  constructor(readonly kind: CatalogErrorKind) {
    super(kind);
  }
}

/** A searchable store. Apple is one; another service would implement this and replace it in app.config. */
export interface MusicCatalog {
  songs(term: string, signal?: AbortSignal): Promise<readonly CatalogSong[]>;
  albums(term: string, signal?: AbortSignal): Promise<readonly CatalogAlbum[]>;
  artists(term: string, signal?: AbortSignal): Promise<readonly CatalogArtist[]>;
  albumSongs(albumId: number, signal?: AbortSignal): Promise<readonly CatalogSong[]>;
  artistSongs(artistId: number, signal?: AbortSignal): Promise<readonly CatalogSong[]>;
  songsById(ids: readonly number[], signal?: AbortSignal): Promise<readonly CatalogSong[]>;
}

export const MUSIC_CATALOG = new InjectionToken<MusicCatalog>('MUSIC_CATALOG');
