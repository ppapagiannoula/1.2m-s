import { DestroyRef, InjectionToken, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { shortClock } from '../../../core/utils/format';
import { AudioPlayerService } from '../../player/services/audio-player.service';
import { CatalogSong } from '../models/catalog';

export const PREVIEW_AUDIO = new InjectionToken<HTMLAudioElement>('PREVIEW_AUDIO', {
  providedIn: 'root',
  factory: () => new Audio(),
});

export type PreviewState = 'idle' | 'loading' | 'playing' | 'error';

/**
 * Plays one store preview at a time, streamed. Kept apart from the disc player: previews are
 * promotional, so they stay next to their store link and never enter the library or queue.
 */
@Injectable({ providedIn: 'root' })
export class PreviewPlayerService {
  private readonly audio = inject(PREVIEW_AUDIO);
  private readonly player = inject(AudioPlayerService);
  private readonly listeners = new AbortController();

  private readonly _song = signal<CatalogSong | null>(null);
  private readonly _time = signal(0);
  private readonly _duration = signal(0);
  private readonly _state = signal<PreviewState>('idle');

  readonly song = this._song.asReadonly();
  readonly songId = computed(() => this._song()?.id ?? null);
  readonly time = this._time.asReadonly();
  /** Seconds of preview. 0 until known. */
  readonly duration = this._duration.asReadonly();
  readonly state = this._state.asReadonly();
  /** 0 to 1. */
  readonly progress = computed(() => (this._duration() > 0 ? Math.min(this._time() / this._duration(), 1) : 0));

  constructor() {
    const audio = this.audio;
    const on = (event: string, handler: () => void) =>
      audio.addEventListener(event, handler, { signal: this.listeners.signal });
    on('playing', () => this._state.set('playing'));
    on('waiting', () => this._state.set('loading'));
    on('timeupdate', () => this._time.set(audio.currentTime));
    on('durationchange', () => Number.isFinite(audio.duration) && this._duration.set(audio.duration));
    on('ended', () => this.stop());
    on('error', () => this._song() !== null && this._state.set('error'));

    // Previews follow the disc's volume, and give way when the disc starts.
    effect(() => {
      audio.volume = this.player.volume();
    });
    effect(() => {
      const status = this.player.status();
      if (status === 'playing' || status === 'loading') untracked(() => this.stop());
    });

    inject(DestroyRef).onDestroy(() => {
      this.listeners.abort();
      this.stop();
    });
  }

  /** The song's length, or how far its preview has got. */
  lengthOf(song: CatalogSong): string {
    if (this.songId() !== song.id || !this._duration()) return shortClock(song.duration);
    return `${shortClock(this._time())} / ${shortClock(this._duration())}`;
  }

  async toggle(song: CatalogSong): Promise<void> {
    if (!song.previewUrl) return;
    const active = this.songId() === song.id && this._state() !== 'error';
    this.stop();
    if (active) return;

    this.player.pause();
    this._song.set(song);
    this._state.set('loading');
    this.audio.src = song.previewUrl;
    try {
      await this.audio.play();
      if (this.songId() === song.id) this._state.set('playing');
    } catch (error) {
      // AbortError means another preview or stop() took over.
      if ((error as DOMException).name !== 'AbortError' && this.songId() === song.id) this._state.set('error');
    }
  }

  stop(): void {
    if (this._song() === null) return;
    this._song.set(null);
    this._state.set('idle');
    this._time.set(0);
    this._duration.set(0);
    this.audio.pause();
    this.audio.removeAttribute('src');
  }
}
