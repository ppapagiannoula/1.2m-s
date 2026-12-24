import { Track } from '../core/models/track';
import { CatalogSong } from '../features/discover/models/catalog';
import { StoredTrack } from '../features/library/services/track-store';

/** Just enough of HTMLAudioElement for AudioPlayerService. */
export class FakeAudio extends EventTarget {
  src = '';
  crossOrigin: string | null = null;
  preload = '';
  volume = 1;
  muted = false;
  paused = true;
  currentTime = 0;
  duration = NaN;
  playError: DOMException | null = null;

  play(): Promise<void> {
    if (this.playError) return Promise.reject(this.playError);
    this.paused = false;
    return Promise.resolve();
  }

  pause(): void {
    this.paused = true;
    this.dispatchEvent(new Event('pause'));
  }

  load(): void {}

  removeAttribute(): void {
    this.src = '';
  }

  emit(type: string): void {
    this.dispatchEvent(new Event(type));
  }
}

export class MemoryTrackStore {
  readonly rows = new Map<string, StoredTrack>();
  all = () => Promise.resolve([...this.rows.values()]);
  put = (row: StoredTrack) => {
    this.rows.set(row.id, row);
    return Promise.resolve();
  };
  delete = (id: string) => {
    this.rows.delete(id);
    return Promise.resolve();
  };
}

export const track = (id: string, duration = 240): Track => ({
  id,
  title: `Track ${id}`,
  artist: 'Artist',
  album: 'Album',
  source: 'Test',
  duration,
  url: `https://example.org/${id}.mp3`,
  origin: 'sample',
});

export const song = (id: number): CatalogSong => ({
  id,
  title: `Song ${id}`,
  artist: 'Artist',
  album: 'Album',
  duration: 200,
  artworkUrl: '',
  previewUrl: `https://example.org/${id}.m4a`,
  storeUrl: `https://example.org/${id}`,
});
