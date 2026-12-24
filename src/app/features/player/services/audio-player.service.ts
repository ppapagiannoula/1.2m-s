import { DestroyRef, InjectionToken, Injectable, computed, inject, signal } from '@angular/core';
import { Track } from '../../../core/models/track';
import { EqualizerService } from '../../equalizer/services/equalizer.service';
import { PreferencesService } from '../../../core/services/preferences.service';

export const AUDIO_ELEMENT = new InjectionToken<HTMLAudioElement>('AUDIO_ELEMENT', {
  providedIn: 'root',
  factory: () => new Audio(),
});

export type PlayerStatus = 'empty' | 'loading' | 'paused' | 'playing' | 'error';

const isVolume = (v: unknown): v is number => typeof v === 'number' && v >= 0 && v <= 1;

/** The only place that touches the media element. Knows nothing about queues or views. */
@Injectable({ providedIn: 'root' })
export class AudioPlayerService {
  private readonly audio = inject(AUDIO_ELEMENT);
  private readonly equalizer = inject(EqualizerService);
  private readonly preferences = inject(PreferencesService);
  private readonly listeners = new AbortController();
  private endedHandler: () => void = () => undefined;

  private readonly _status = signal<PlayerStatus>('empty');
  private readonly _track = signal<Track | null>(null);
  private readonly _currentTime = signal(0);
  private readonly _duration = signal(0);
  private readonly _volume = signal(this.preferences.read('volume', 8 / 12, isVolume));
  private readonly _muted = signal(false);
  private readonly _error = signal<string | null>(null);

  readonly status = this._status.asReadonly();
  readonly track = this._track.asReadonly();
  readonly currentTime = this._currentTime.asReadonly();
  readonly duration = this._duration.asReadonly();
  readonly volume = this._volume.asReadonly();
  readonly muted = this._muted.asReadonly();
  readonly error = this._error.asReadonly();
  readonly isPlaying = computed(() => this._status() === 'playing');
  readonly progress = computed(() => (this._duration() > 0 ? Math.min(this._currentTime() / this._duration(), 1) : 0));
  readonly remaining = computed(() => Math.max(this._duration() - this._currentTime(), 0));

  constructor() {
    const audio = this.audio;
    // Needed so Web Audio may read cross-origin samples.
    audio.crossOrigin = 'anonymous';
    audio.preload = 'metadata';
    audio.volume = this._volume();

    const on = (event: string, handler: () => void) =>
      audio.addEventListener(event, handler, { signal: this.listeners.signal });

    on('timeupdate', () => this._currentTime.set(audio.currentTime));
    on('durationchange', () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) this._duration.set(audio.duration);
    });
    on('waiting', () => this._status.set('loading'));
    on('playing', () => this._status.set('playing'));
    on('canplay', () => {
      if (this._status() === 'loading') this._status.set(audio.paused ? 'paused' : 'playing');
    });
    on('pause', () => {
      if (this._status() !== 'error' && this._status() !== 'empty') this._status.set('paused');
    });
    on('ended', () => this.endedHandler());
    on('error', () => this.fail('This track could not be loaded. It may be missing or unsupported.'));

    inject(DestroyRef).onDestroy(() => {
      this.listeners.abort();
      audio.pause();
      audio.removeAttribute('src');
    });
  }

  onEnded(handler: () => void): void {
    this.endedHandler = handler;
  }

  load(track: Track): void {
    this._track.set(track);
    this._error.set(null);
    this._currentTime.set(0);
    this._duration.set(track.duration);
    this._status.set('paused');
    this.audio.src = track.url;
  }

  unload(): void {
    this.audio.pause();
    this.audio.removeAttribute('src');
    this.audio.load();
    this._track.set(null);
    this._error.set(null);
    this._currentTime.set(0);
    this._duration.set(0);
    this._status.set('empty');
  }

  async play(): Promise<void> {
    if (!this._track()) return;
    // A failed load stays failed until the source is set again.
    if (this._status() === 'error') this.load(this._track()!);
    this.equalizer.connect(this.audio);
    this._error.set(null);
    this._status.set('loading');
    try {
      await this.audio.play();
      this._status.set('playing');
    } catch (error) {
      const name = (error as DOMException).name;
      // A newer load() or pause() interrupted this request: nothing went wrong.
      if (name === 'AbortError') return;
      if (name === 'NotAllowedError') {
        this._status.set('paused');
        this._error.set('Your browser blocked autoplay. Press play to start.');
      } else {
        this.fail('This track could not be played.');
      }
    }
  }

  pause(): void {
    this.audio.pause();
    if (this._status() === 'loading' || this._status() === 'playing') this._status.set('paused');
  }

  stop(): void {
    this.pause();
    this.seek(0);
  }

  seek(seconds: number): void {
    if (!this._track()) return;
    const limit = this._duration() || seconds;
    const time = Math.max(0, Math.min(seconds, limit));
    this.audio.currentTime = time;
    this._currentTime.set(time);
  }

  setVolume(volume: number): void {
    const value = Math.max(0, Math.min(volume, 1));
    this.audio.volume = value;
    this._volume.set(value);
    this.preferences.write('volume', value);
    if (this._muted() && value > 0) this.toggleMute();
  }

  toggleMute(): void {
    this._muted.update((m) => !m);
    this.audio.muted = this._muted();
  }

  private fail(message: string): void {
    if (!this._track()) return;
    this._status.set('error');
    this._error.set(message);
  }
}
