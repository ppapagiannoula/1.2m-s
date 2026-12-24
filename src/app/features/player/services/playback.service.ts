import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { Track } from '../../../core/models/track';
import { STATION_COUNT } from '../../../core/utils/format';
import { MusicLibraryService } from '../../library/services/music-library.service';
import { AudioPlayerService } from './audio-player.service';

export const LID_LOAD_MS = 1200;

/** Queue, track order and the lid: what plays next. AudioPlayerService does the playing. */
@Injectable({ providedIn: 'root' })
export class PlaybackService {
  private readonly library = inject(MusicLibraryService);
  private readonly player = inject(AudioPlayerService);

  private readonly ids = signal<readonly string[]>([]);
  private readonly known = new Set<string>();
  /** Play order while shuffle is on. */
  private order: string[] = [];
  private lidTimer: ReturnType<typeof setTimeout> | undefined;

  private readonly section = signal<{ trackId: string; start: number; end: number } | null>(null);
  /** The part of the current track that repeats, if any. */
  readonly loop = this.section.asReadonly();
  readonly queue = this.ids.asReadonly();
  readonly shuffle = signal(false);
  readonly repeat = signal(true);
  readonly lidOpen = signal(false);
  readonly discLoading = signal(false);
  /** 1-based position of the current track in the library; the "disc number". */
  readonly trackNumber = computed(() => {
    const id = this.player.track()?.id;
    return this.library.tracks().findIndex((t) => t.id === id) + 1;
  });

  constructor() {
    this.player.onEnded(() => {
      const loop = this.section();
      if (loop && loop.trackId === this.player.track()?.id) this.playFrom(loop.start);
      else this.advance(1, true);
    });
    effect(() => {
      const loop = this.section();
      if (!loop) return;
      const id = this.player.track()?.id;
      const time = this.player.currentTime();
      untracked(() => {
        if (loop.trackId !== id) this.section.set(null);
        else if (time >= loop.end) this.player.seek(loop.start);
      });
    });
    effect(() => {
      const tracks = this.library.tracks();
      untracked(() => this.sync(tracks));
    });
  }

  /** New library tracks join the queue; deleted ones leave it. */
  sync(tracks: readonly Track[]): void {
    const present = new Set(tracks.map((t) => t.id));
    const fresh = tracks.filter((t) => !this.known.has(t.id)).map((t) => t.id);
    fresh.forEach((id) => this.known.add(id));
    this.known.forEach((id) => present.has(id) || this.known.delete(id));
    this.ids.update((ids) => [...ids.filter((id) => present.has(id)), ...fresh]);
    this.order = [];

    const current = this.player.track();
    if (current && !present.has(current.id)) this.player.unload();
    if (!this.player.track() && tracks.length) this.player.load(tracks[0]);
  }

  isQueued(id: string): boolean {
    return this.ids().includes(id);
  }

  enqueue(id: string): void {
    if (!this.isQueued(id) && this.library.find(id)) {
      this.ids.update((ids) => [...ids, id]);
      this.order = [];
    }
  }

  dequeue(id: string): void {
    this.ids.update((ids) => ids.filter((other) => other !== id));
    this.order = [];
  }

  /** Selects a track and plays it. Selecting the current one resumes it. */
  playTrack(id: string): void {
    const track = this.library.find(id);
    if (!track) return;
    this.closeLidNow();
    if (this.player.track()?.id !== id) this.player.load(track);
    void this.player.play();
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
    this.order = [];
  }

  toggleRepeat(): void {
    this.repeat.update((on) => !on);
  }

  /** Station n (1-24) sits n/24 of the way through the track. */
  seekStation(station: number): void {
    const duration = this.player.duration();
    this.section.set(null);
    if (duration) this.player.seek(Math.min((station / STATION_COUNT) * duration, duration - 0.5));
  }

  /** Plays the current track from a moment, closing the lid if it is open. */
  playFrom(seconds: number): void {
    if (!this.player.track()) return;
    this.closeLidNow();
    this.player.seek(seconds);
    void this.player.play();
  }

  /** Plays the part between two times once, or keeps repeating it. */
  playSection(start: number, end: number, repeat: boolean): void {
    const trackId = this.player.track()?.id;
    if (!trackId) return;
    this.section.set(repeat ? { trackId, start, end } : null);
    this.playFrom(start);
  }

  stopLooping(): void {
    this.section.set(null);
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

  private advance(step: 1 | -1, automatic: boolean): void {
    const currentId = this.player.track()?.id ?? '';
    const order = this.playOrder(currentId);
    if (!order.length) {
      if (automatic) this.player.stop();
      return;
    }
    const index = order.indexOf(currentId);
    let target: number;
    if (index === -1) {
      // The current track was taken out of the queue: continue from its place in the library.
      const tracks = this.library.tracks();
      const at = tracks.findIndex((t) => t.id === currentId);
      const after = tracks.slice(at + 1).find((t) => order.includes(t.id));
      target = after ? order.indexOf(after.id) : 0;
    } else {
      target = index + step;
    }

    const wraps = target < 0 || target >= order.length;
    if (wraps && automatic && !this.repeat()) {
      this.player.stop();
      return;
    }
    const id = order[(target + order.length) % order.length];
    const track = this.library.find(id);
    if (!track) return;
    const resume = automatic || this.player.isPlaying() || this.player.status() === 'loading';
    if (id !== currentId) this.player.load(track);
    else this.player.seek(0);
    if (resume && !this.lidOpen()) void this.player.play();
  }

  private playOrder(currentId: string): readonly string[] {
    if (!this.shuffle()) {
      // Library order, whatever order tracks were queued in.
      const queued = new Set(this.ids());
      return this.library
        .tracks()
        .filter((t) => queued.has(t.id))
        .map((t) => t.id);
    }
    if (!this.order.length) {
      const rest = this.ids().filter((id) => id !== currentId);
      for (let i = rest.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [rest[i], rest[j]] = [rest[j], rest[i]];
      }
      this.order = this.isQueued(currentId) ? [currentId, ...rest] : rest;
    }
    return this.order;
  }
}
