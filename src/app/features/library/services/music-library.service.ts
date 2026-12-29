import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { Track } from '../../../core/models/track';
import { NotificationService } from '../../../core/services/notification.service';
import { counted } from '../../../core/utils/format';
import { PreferencesService } from '../../../core/services/preferences.service';
import { MUSIC_PROVIDERS } from '../models/music-provider';
import { DURATION_PROBE } from './audio-metadata';
import { StoredTrack, TrackStore } from './track-store';

export interface ImportResult {
  readonly added: readonly Track[];
  readonly rejected: readonly string[];
}

const MP3_TYPES = new Set(['audio/mpeg', 'audio/mp3']);

const isBoolean = (v: unknown): v is boolean => typeof v === 'boolean';

export function isMp3(file: File): boolean {
  return MP3_TYPES.has(file.type) || (file.type === '' && /\.mp3$/i.test(file.name));
}

const titleFromName = (name: string): string =>
  name
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[_]+/g, ' ')
    .trim() || 'Untitled';

/** Owns the list of tracks and the lifetime of every object URL it creates. */
@Injectable({ providedIn: 'root' })
export class MusicLibraryService {
  private readonly providers = inject(MUSIC_PROVIDERS, { optional: true }) ?? [];
  private readonly store = inject(TrackStore);
  private readonly probe = inject(DURATION_PROBE);
  private readonly notifications = inject(NotificationService);
  private readonly preferences = inject(PreferencesService);

  private readonly items = signal<readonly Track[]>([]);
  private readonly objectUrls = new Map<string, string>();
  private readonly pending = signal(0);
  private initialised: Promise<void> | undefined;

  readonly tracks = this.items.asReadonly();
  /** Demo tracks are in the library from the first visit, until the visitor removes them. */
  readonly hasDemos = computed(() => this.items().some((t) => t.origin === 'sample'));
  readonly isImporting = computed(() => this.pending() > 0);
  readonly isLoading = signal(true);
  readonly importedFiles = computed(() => this.items().filter((t) => t.origin === 'file'));

  constructor() {
    inject(DestroyRef).onDestroy(() => this.objectUrls.forEach((url) => URL.revokeObjectURL(url)));
  }

  find(id: string | null): Track | undefined {
    return this.items().find((t) => t.id === id);
  }

  /** Restores what was imported earlier, and the demo tracks unless they were removed. Safe to call more than once. */
  init(): Promise<void> {
    this.initialised ??= this.load();
    return this.initialised;
  }

  /** Puts the demo tracks at the top of the library and remembers that they were wanted. */
  async addDemos(): Promise<void> {
    await this.init();
    if (this.hasDemos()) return;
    if (await this.loadDemos()) this.preferences.write('demos', true);
  }

  removeDemos(): void {
    this.items.update((list) => list.filter((t) => t.origin !== 'sample'));
    this.preferences.write('demos', false);
  }

  async importFiles(files: Iterable<File>): Promise<ImportResult> {
    const added: Track[] = [];
    const rejected: string[] = [];
    let unsaved = 0;
    this.pending.update((n) => n + 1);
    try {
      for (const file of files) {
        if (!isMp3(file)) {
          rejected.push(file.name);
          continue;
        }
        const id = crypto.randomUUID();
        const url = URL.createObjectURL(file);
        let duration: number;
        try {
          duration = await this.probe(url);
        } catch {
          URL.revokeObjectURL(url);
          rejected.push(file.name);
          continue;
        }
        const stored: StoredTrack = {
          id,
          title: titleFromName(file.name),
          artist: 'Local file',
          duration,
          addedAt: Date.now() + added.length,
          blob: file,
        };
        this.objectUrls.set(id, url);
        const track = this.toTrack(stored, url);
        added.push(track);
        this.items.update((list) => [...list, track]);
        await this.store.put(stored).catch(() => unsaved++);
      }
    } finally {
      this.pending.update((n) => n - 1);
    }
    this.report(added.length, rejected, unsaved);
    return { added, rejected };
  }

  /** Adds a track that streams from a direct audio URL. */
  async addFromUrl(input: string): Promise<Track | null> {
    const url = this.parseUrl(input);
    if (!url) {
      this.notifications.error('Enter a full http or https address of an audio file.');
      return null;
    }
    const existing = this.items().find((t) => t.url === url.href);
    if (existing) return existing;

    this.pending.update((n) => n + 1);
    try {
      const duration = await this.probe(url.href);
      const stored: StoredTrack = {
        id: crypto.randomUUID(),
        title: titleFromName(decodeURIComponent(url.pathname.split('/').pop() || url.hostname)),
        artist: url.hostname,
        duration,
        addedAt: Date.now(),
        url: url.href,
      };
      const track = this.toTrack(stored, url.href);
      this.items.update((list) => [...list, track]);
      await this.store.put(stored).catch(() => undefined);
      this.notifications.info(`Added “${track.title}”.`);
      return track;
    } catch {
      this.notifications.error('That address could not be played. The server must allow cross-origin audio.');
      return null;
    } finally {
      this.pending.update((n) => n - 1);
    }
  }

  /** Removes an imported track and releases its memory. Sample tracks stay. */
  async remove(id: string): Promise<void> {
    const track = this.find(id);
    if (!track || track.origin === 'sample') return;
    this.items.update((list) => list.filter((t) => t.id !== id));
    const objectUrl = this.objectUrls.get(id);
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
      this.objectUrls.delete(id);
    }
    await this.store.delete(id).catch(() => this.notifications.error('Could not delete the saved copy.'));
  }

  private async load(): Promise<void> {
    if (this.preferences.read('demos', true, isBoolean)) await this.loadDemos();
    try {
      const restored = (await this.store.all()).map((stored) => {
        if (!stored.blob) return this.toTrack(stored, stored.url ?? '');
        const url = URL.createObjectURL(stored.blob);
        this.objectUrls.set(stored.id, url);
        return this.toTrack(stored, url);
      });
      const known = new Set(this.items().map((t) => t.id));
      this.items.update((list) => [...list, ...restored.filter((t) => !known.has(t.id))]);
    } catch {
      this.notifications.error('Saved imports could not be restored.');
    }
    this.isLoading.set(false);
  }

  private async loadDemos(): Promise<boolean> {
    try {
      const demos = (await Promise.all(this.providers.map((p) => p.load()))).flat();
      this.items.update((list) => [...demos, ...list]);
      return demos.length > 0;
    } catch {
      this.notifications.error('The demo library could not be loaded.');
      return false;
    }
  }

  private toTrack(stored: StoredTrack, url: string): Track {
    const origin = stored.blob ? 'file' : 'url';
    return {
      id: stored.id,
      title: stored.title,
      artist: stored.artist,
      album: 'Imported',
      source: origin === 'file' ? 'Local file, stays in your browser' : stored.artist,
      duration: stored.duration,
      url,
      origin,
      size: stored.blob?.size,
    };
  }

  private parseUrl(input: string): URL | null {
    try {
      const url = new URL(input.trim());
      return url.protocol === 'http:' || url.protocol === 'https:' ? url : null;
    } catch {
      return null;
    }
  }

  private report(added: number, rejected: readonly string[], unsaved: number): void {
    const count = counted(added, 'track');
    if (rejected.length) {
      const names = rejected.slice(0, 3).join(', ') + (rejected.length > 3 ? '…' : '');
      this.notifications.error(`${added ? `Added ${count}. ` : ''}Not a readable MP3: ${names}`);
    } else if (unsaved) {
      this.notifications.error(`Added ${count}, but the browser could not save them for next time.`);
    } else if (added) {
      this.notifications.info(`Added ${count}.`);
    }
  }
}
