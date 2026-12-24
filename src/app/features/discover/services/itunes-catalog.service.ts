import { Injectable } from '@angular/core';
import { CatalogAlbum, CatalogArtist, CatalogError, CatalogSong, MusicCatalog } from '../models/catalog';

const BASE = 'https://itunes.apple.com';
/** Apple documents "approximately 20 calls per minute". */
export const CALLS_PER_MINUTE = 20;

/** The fields read from an iTunes Search API result; all are optional in practice. */
interface Raw {
  wrapperType?: string;
  kind?: string;
  trackId?: number;
  trackName?: string;
  trackTimeMillis?: number;
  trackViewUrl?: string;
  previewUrl?: string;
  collectionId?: number;
  collectionName?: string;
  releaseDate?: string;
  trackCount?: number;
  artistId?: number;
  artistName?: string;
  primaryGenreName?: string;
  artworkUrl100?: string;
}

const https = (url: string | undefined): string => (url?.startsWith('https://') ? url : '');

const artwork = (url: string | undefined): string => https(url).replace('100x100bb', '200x200bb');

/** The store front of the visitor's locale, so links and availability match where they are. */
function country(): string {
  const region = /-([A-Z]{2})\b/.exec(globalThis.navigator?.language ?? '')?.[1];
  return region ?? 'US';
}

function toSongs(rows: readonly Raw[]): CatalogSong[] {
  return rows.flatMap((r) => {
    if (r.kind !== 'song' || !r.trackId || !r.trackName) return [];
    return {
      id: r.trackId,
      title: r.trackName,
      artist: r.artistName ?? 'Unknown artist',
      album: r.collectionName ?? '',
      duration: Math.round((r.trackTimeMillis ?? 0) / 1000),
      artworkUrl: artwork(r.artworkUrl100),
      previewUrl: https(r.previewUrl) || null,
      storeUrl: https(r.trackViewUrl),
    };
  });
}

/**
 * The public iTunes Search API: no key, callable from the browser. Responses are kept in memory
 * for the visit so repeated searches do not count against the rate limit.
 */
@Injectable()
export class ItunesCatalogService implements MusicCatalog {
  private readonly cache = new Map<string, readonly Raw[]>();
  private calls: number[] = [];

  async songs(term: string, signal?: AbortSignal): Promise<readonly CatalogSong[]> {
    return toSongs(await this.get('search', { term, media: 'music', entity: 'song', limit: '25' }, signal));
  }

  async albums(term: string, signal?: AbortSignal): Promise<readonly CatalogAlbum[]> {
    const rows = await this.get('search', { term, media: 'music', entity: 'album', limit: '25' }, signal);
    return rows.flatMap((r) => {
      if (!r.collectionId || !r.collectionName) return [];
      return {
        id: r.collectionId,
        title: r.collectionName,
        artist: r.artistName ?? 'Unknown artist',
        artworkUrl: artwork(r.artworkUrl100),
        year: r.releaseDate?.slice(0, 4) ?? '',
        songCount: r.trackCount ?? 0,
      };
    });
  }

  async artists(term: string, signal?: AbortSignal): Promise<readonly CatalogArtist[]> {
    const rows = await this.get('search', { term, media: 'music', entity: 'musicArtist', limit: '25' }, signal);
    return rows.flatMap((r) =>
      r.artistId && r.artistName ? { id: r.artistId, name: r.artistName, genre: r.primaryGenreName ?? '' } : [],
    );
  }

  async albumSongs(albumId: number, signal?: AbortSignal): Promise<readonly CatalogSong[]> {
    return toSongs(await this.get('lookup', { id: String(albumId), entity: 'song', limit: '200' }, signal));
  }

  async artistSongs(artistId: number, signal?: AbortSignal): Promise<readonly CatalogSong[]> {
    return toSongs(await this.get('lookup', { id: String(artistId), entity: 'song', limit: '50' }, signal));
  }

  async songsById(ids: readonly number[], signal?: AbortSignal): Promise<readonly CatalogSong[]> {
    if (!ids.length) return [];
    return toSongs(await this.get('lookup', { id: ids.join(','), entity: 'song' }, signal));
  }

  private async get(path: string, params: Record<string, string>, signal?: AbortSignal): Promise<readonly Raw[]> {
    const url = `${BASE}/${path}?${new URLSearchParams({ ...params, country: country() })}`;
    const cached = this.cache.get(url);
    if (cached) return cached;

    const now = Date.now();
    this.calls = this.calls.filter((at) => now - at < 60_000);
    if (this.calls.length >= CALLS_PER_MINUTE) throw new CatalogError('busy');
    this.calls.push(now);

    let response: Response;
    try {
      response = await fetch(url, { signal });
    } catch (error) {
      if (signal?.aborted) throw error;
      throw new CatalogError('offline');
    }
    // Apple answers 403 as well as 429 when it throttles.
    if (response.status === 403 || response.status === 429) throw new CatalogError('busy');
    if (!response.ok) throw new CatalogError('server');
    let rows: unknown;
    try {
      rows = ((await response.json()) as { results?: unknown }).results;
    } catch (error) {
      if (signal?.aborted) throw error;
      throw new CatalogError('server');
    }
    if (!Array.isArray(rows)) throw new CatalogError('server');
    this.cache.set(url, rows as Raw[]);
    return rows as Raw[];
  }
}
