import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { Track } from '../../../core/models/track';
import { PreferencesService } from '../../../core/services/preferences.service';
import { STATION_COUNT } from '../../../core/utils/format';
import { MusicLibraryService } from '../../library/services/music-library.service';
import { AudioPlayerService } from './audio-player.service';

export const LID_LOAD_MS = 1200;

const isBoolean = (v: unknown): v is boolean => typeof v === 'boolean';

function shuffled(ids: readonly string[]): string[] {
  const out = [...ids];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Queue, track order and the lid: what plays next. AudioPlayerService does the playing. */
@Injectable({ providedIn: 'root' })
export class PlaybackService {
  private readonly library = inject(MusicLibraryService);
  private readonly player = inject(AudioPlayerService);
  private readonly preferences = inject(PreferencesService);

  private readonly ids = signal<readonly string[]>([]);
  /** Where the library order continues once the queue is empty. */
  private anchor = '';
  /** Play order while shuffle is on: one round, in which every track comes up once. */
  private order: string[] = [];
  private lidTimer: ReturnType<typeof setTimeout> | undefined;

  /** Tracks asked for by hand. They play before the library carries on. */
  readonly queue = this.ids.asReadonly();
  readonly shuffle = signal(this.preferences.read('shuffle', false, isBoolean));
  /** Repeats the current song. Next still moves on. */
  readonly repeat = signal(this.preferences.read('repeat-song', false, isBoolean));
  readonly lidOpen = signal(false);
  readonly discLoading = signal(false);
  /** 1-based position of the current track in the library; the "disc number". */
  readonly trackNumber = computed(() => {
    const id = this.player.track()?.id;
    return this.library.tracks().findIndex((t) => t.id === id) + 1;
  });

  constructor() {
    this.player.onEnded(() => (this.repeat() ? this.playFrom(0) : this.advance(1, true)));
    effect(() => {
      const tracks = this.library.tracks();
      untracked(() => this.sync(tracks));
    });
  }

  /** Drops deleted tracks, and puts the first track on an empty disc. */
  sync(tracks: readonly Track[]): void {
    const present = new Set(tracks.map((t) => t.id));
    this.ids.update((ids) => (ids.every((id) => present.has(id)) ? ids : ids.filter((id) => present.has(id))));
    this.order = [];

    const current = this.player.track();
    if (current && !present.has(current.id)) this.player.unload();
    if (!this.player.track() && tracks.length) this.load(tracks[0]);
  }

  /** 0 plays next, 1 after that, and so on. -1 when not queued. */
  queuePosition(id: string): number {
    return this.ids().indexOf(id);
  }

  enqueue(id: string): void {
    if (this.queuePosition(id) === -1 && this.library.find(id)) this.ids.update((ids) => [...ids, id]);
  }

  dequeue(id: string): void {
    this.ids.update((ids) => ids.filter((other) => other !== id));
  }

  /** Selects a track and plays it. Selecting the current one resumes it. */
  playTrack(id: string): void {
    const track = this.library.find(id);
    if (!track) return;
    this.closeLidNow();
    this.dequeue(id);
    if (this.player.track()?.id !== id) this.load(track);
    void this.player.play();
  }

  /** Imports files and puts the first one on the disc. */
  async importFiles(files: Iterable<File>): Promise<void> {
    const { added } = await this.library.importFiles(files);
    if (added.length) this.cue(added[0].id);
  }

  /** Puts a newly added track on the disc without playing it, unless something is playing. */
  cue(id: string): void {
    const track = this.library.find(id);
    if (!track || this.player.isPlaying() || this.player.status() === 'loading') return;
    this.sync(this.library.tracks());
    this.closeLidNow();
    this.load(track);
  }

  toggle(): void {
    if (this.lidOpen() || this.discLoading()) return;
    if (this.player.isPlaying() || this.player.status() === 'loading') this.player.pause();
    else void this.player.play();
  }

  stop(): void {
    this.player.stop();
  }

  next(): void {
    this.advance(1, false);
  }

  /** Restarts the track after three seconds, like a CD player. */
  previous(): void {
    if (this.player.currentTime() > 3) this.player.seek(0);
    else this.advance(-1, false);
  }

  toggleShuffle(): void {
    this.shuffle.update((on) => !on);
    this.preferences.write('shuffle', this.shuffle());
    this.order = [];
  }

  toggleRepeat(): void {
    this.repeat.update((on) => !on);
    this.preferences.write('repeat-song', this.repeat());
  }

  /** Station n (1-24) sits n/24 of the way through the track. */
  seekStation(station: number): void {
    const duration = this.player.duration();
    if (duration) this.player.seek(Math.min((station / STATION_COUNT) * duration, duration - 0.5));
  }

  /** Plays the current track from a moment, closing the lid if it is open. */
  playFrom(seconds: number): void {
    if (!this.player.track()) return;
    this.closeLidNow();
    this.player.seek(seconds);
    void this.player.play();
  }

  /** Open: the disc stops. Close: it loads, then plays from the start. */
  toggleLid(): void {
    clearTimeout(this.lidTimer);
    if (!this.lidOpen()) {
      this.discLoading.set(false);
      this.lidOpen.set(true);
      this.player.stop();
      return;
    }
    this.lidOpen.set(false);
    if (!this.player.track()) return;
    this.discLoading.set(true);
    this.lidTimer = setTimeout(() => {
      this.discLoading.set(false);
      this.player.seek(0);
      void this.player.play();
    }, LID_LOAD_MS);
  }

  private closeLidNow(): void {
    clearTimeout(this.lidTimer);
    this.lidOpen.set(false);
    this.discLoading.set(false);
  }

  private load(track: Track): void {
    if (this.order.length && track.id !== this.anchor) {
      // A track picked by hand comes next in the round, so the rest of the round is still to come.
      const order = this.order.filter((id) => id !== track.id);
      order.splice(order.indexOf(this.anchor) + 1, 0, track.id);
      this.order = order;
    }
    this.anchor = track.id;
    this.player.load(track);
  }

  private advance(step: 1 | -1, automatic: boolean): void {
    const resume = automatic || this.player.isPlaying() || this.player.status() === 'loading';
    const queued = step === 1 ? this.library.find(this.ids()[0] ?? null) : undefined;
    if (queued) {
      this.dequeue(queued.id);
      // Not load(): the library order carries on from where it was left.
      this.player.load(queued);
    } else if (!this.advanceInLibrary(step, automatic)) {
      return;
    }
    if (resume && !this.lidOpen()) void this.player.play();
  }

  /** False when there is nothing more to play. */
  private advanceInLibrary(step: 1 | -1, automatic: boolean): boolean {
    let order = this.playOrder();
    const index = order.indexOf(this.anchor);
    // Going back from a queued track returns to the one it interrupted.
    const interrupted = step === -1 && this.player.track()?.id !== this.anchor && index !== -1;
    const target = interrupted ? index : index + step;
    const wraps = target < 0 || target >= order.length;
    if (!order.length || (wraps && automatic)) {
      if (automatic) this.player.stop();
      return false;
    }
    if (wraps && this.shuffle()) {
      if (step === -1) {
        // Nothing came before the first track of a round.
        this.player.seek(0);
        return true;
      }
      order = this.order = this.nextRound(order);
    }
    const track = this.library.find(order[(target + order.length) % order.length]);
    if (!track) return false;
    this.anchor = track.id;
    if (track.id === this.player.track()?.id) this.player.seek(0);
    else this.player.load(track);
    return true;
  }

  private playOrder(): readonly string[] {
    const ids = this.library.tracks().map((t) => t.id);
    if (!this.shuffle()) return ids;
    if (!this.order.length) {
      const rest = shuffled(ids.filter((id) => id !== this.anchor));
      this.order = ids.includes(this.anchor) ? [this.anchor, ...rest] : rest;
    }
    return this.order;
  }

  /** A new mix that does not open with the track that just played. */
  private nextRound(ids: readonly string[]): string[] {
    const order = shuffled(ids.filter((id) => id !== this.anchor));
    if (ids.includes(this.anchor)) order.splice(1 + Math.floor(Math.random() * order.length), 0, this.anchor);
    return order;
  }
}
