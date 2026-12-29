import { Injectable, computed, inject, signal } from '@angular/core';
import { Track } from '../../../core/models/track';
import { PreferencesService } from '../../../core/services/preferences.service';
import { CatalogSong } from '../models/catalog';
import { MixDetails, MixItem, itemDuration, songKey, trackKey } from '../models/mix';

const isSong = (s: unknown): s is CatalogSong =>
  typeof (s as CatalogSong)?.id === 'number' && typeof (s as CatalogSong)?.title === 'string';

const isSongs = (v: unknown): v is CatalogSong[] => Array.isArray(v) && v.every(isSong);

const isItems = (v: unknown): v is MixItem[] =>
  Array.isArray(v) &&
  v.every(
    (i) =>
      typeof i?.key === 'string' &&
      (i.kind === 'apple' ? isSong(i.song) : typeof i.title === 'string' && (!i.match || isSong(i.match))),
  );

const isDetails = (v: unknown): v is MixDetails =>
  typeof (v as MixDetails)?.name === 'string' &&
  typeof (v as MixDetails)?.note === 'string' &&
  typeof (v as MixDetails)?.cover === 'string';

const fromSong = (song: CatalogSong): MixItem => ({ kind: 'apple', key: songKey(song.id), song });

/** The visitor's disc: what they picked, in their order. Metadata only: no audio or artwork is stored. */
@Injectable({ providedIn: 'root' })
export class CollectionService {
  private readonly preferences = inject(PreferencesService);
  private readonly list = signal<readonly MixItem[]>(this.restore());
  private readonly meta = signal(this.preferences.read('mix-details', { name: '', note: '', cover: '' }, isDetails));
  private readonly keys = computed(() => new Set(this.list().map((i) => i.key)));

  readonly items = this.list.asReadonly();
  readonly details = this.meta.asReadonly();
  readonly totalDuration = computed(() => this.list().reduce((sum, i) => sum + itemDuration(i), 0));

  has(key: string): boolean {
    return this.keys().has(key);
  }

  hasSong(id: number): boolean {
    return this.has(songKey(id));
  }

  hasTrack(id: string): boolean {
    return this.has(trackKey(id));
  }

  /** Appends the songs not already there and returns how many that was. */
  add(songs: readonly CatalogSong[]): number {
    const fresh = songs.filter((s) => !this.hasSong(s.id)).map(fromSong);
    if (fresh.length) this.commit([...this.list(), ...fresh]);
    return fresh.length;
  }

  addTrack(track: Track): void {
    const key = trackKey(track.id);
    if (this.has(key)) return;
    const { id: trackId, title, artist, duration } = track;
    this.commit([...this.list(), { kind: 'library', key, trackId, title, artist, duration }]);
  }

  /** Records, or with undefined forgets, the store song that matches a library track. */
  setMatch(key: string, match: CatalogSong | undefined): void {
    this.commit(this.list().map((i) => (i.key === key && i.kind === 'library' ? { ...i, match } : i)));
  }

  remove(key: string): void {
    if (this.has(key)) this.commit(this.list().filter((i) => i.key !== key));
  }

  removeTrack(id: string): void {
    this.remove(trackKey(id));
  }

  /** Moves an item to a position, clamped to the list. */
  move(key: string, to: number): void {
    const list = [...this.list()];
    const from = list.findIndex((i) => i.key === key);
    if (from === -1) return;
    const [item] = list.splice(from, 1);
    list.splice(Math.max(0, Math.min(to, list.length)), 0, item);
    this.commit(list);
  }

  describe(change: Partial<MixDetails>): void {
    this.meta.update((m) => ({ ...m, ...change }));
    this.preferences.write('mix-details', this.meta());
  }

  private restore(): readonly MixItem[] {
    const saved = this.preferences.read<MixItem[] | null>('mix', null, isItems);
    // The first version stored Apple songs only, under another key.
    return saved ?? this.preferences.read('collection', [], isSongs).map(fromSong);
  }

  private commit(items: readonly MixItem[]): void {
    this.list.set(items);
    this.preferences.write('mix', items);
  }
}
