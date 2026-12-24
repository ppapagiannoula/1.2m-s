import { InjectionToken } from '@angular/core';

/** Resolves the duration in seconds, or rejects when the browser cannot decode the source. */
export type DurationProbe = (url: string) => Promise<number>;

export const DURATION_PROBE = new InjectionToken<DurationProbe>('DURATION_PROBE', {
  providedIn: 'root',
  factory: () => (url) =>
    new Promise<number>((resolve, reject) => {
      const audio = new Audio();
      const finish = (error?: Error) => {
        clearTimeout(timer);
        const duration = audio.duration;
        audio.onloadedmetadata = audio.onerror = null;
        audio.removeAttribute('src');
        audio.load();
        if (error) reject(error);
        else resolve(Number.isFinite(duration) ? duration : 0);
      };
      const timer = setTimeout(() => finish(new Error('Timed out reading audio')), 15_000);
      audio.preload = 'metadata';
      audio.crossOrigin = 'anonymous';
      audio.onloadedmetadata = () => finish();
      audio.onerror = () => finish(new Error('Unreadable audio'));
      audio.src = url;
    }),
});
