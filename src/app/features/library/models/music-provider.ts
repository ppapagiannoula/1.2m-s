import { InjectionToken } from '@angular/core';
import { Track } from '../../../core/models/track';

/**
 * A source of tracks. The bundled sample album is one; Spotify or Apple Music would be others.
 * Register an implementation with `{ provide: MUSIC_PROVIDERS, useClass: X, multi: true }`.
 */
export interface MusicProvider {
  readonly id: string;
  readonly label: string;
  load(): Promise<readonly Track[]>;
}

export const MUSIC_PROVIDERS = new InjectionToken<readonly MusicProvider[]>('MUSIC_PROVIDERS');
