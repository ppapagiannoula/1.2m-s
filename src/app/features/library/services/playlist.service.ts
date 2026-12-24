import { Injectable, inject, signal } from '@angular/core';
import { PreferencesService } from '../../../core/services/preferences.service';
import { Playlist, PlaylistExport } from '../models/playlist';
import { MusicLibraryService } from './music-library.service';

const isPlaylists = (v: unknown): v is Playlist[] =>
  Array.isArray(v) && v.every((p) => typeof p?.id === 'string' && Array.isArray(p?.trackIds));

/** Save, rename, delete and export playlists. No UI yet: the design has none. */
@Injectable({ providedIn: 'root' })
export class PlaylistService {
  private readonly preferences = inject(PreferencesService);
  private readonly library = inject(MusicLibraryService);
  private readonly items = signal<readonly Playlist[]>(this.preferences.read('playlists', [], isPlaylists));

  readonly playlists = this.items.asReadonly();

  save(name: string, trackIds: readonly string[]): Playlist {
    const playlist: Playlist = {
      id: crypto.randomUUID(),
      name: name.trim() || 'Untitled playlist',
      trackIds: [...trackIds],
      createdAt: Date.now(),
    };
    this.commit([...this.items(), playlist]);
    return playlist;
  }

  rename(id: string, name: string): void {
    const clean = name.trim();
    if (clean) this.commit(this.items().map((p) => (p.id === id ? { ...p, name: clean } : p)));
  }

  delete(id: string): void {
    this.commit(this.items().filter((p) => p.id !== id));
  }

  export(id: string): PlaylistExport | null {
    const playlist = this.items().find((p) => p.id === id);
    if (!playlist) return null;
    const tracks = playlist.trackIds.flatMap((trackId) => {
      const t = this.library.find(trackId);
      if (!t) return [];
      const meta = { title: t.title, artist: t.artist, duration: t.duration };
      // Object URLs only work in this tab, so local files are exported without one.
      return [t.origin === 'file' ? meta : { ...meta, url: t.url }];
    });
    return { version: 1, name: playlist.name, tracks };
  }

  private commit(playlists: readonly Playlist[]): void {
    this.items.set(playlists);
    this.preferences.write('playlists', playlists);
  }
}
