import { Injectable } from '@angular/core';

/** localStorage wrapper that never throws (private mode, quota, disabled storage). */
@Injectable({ providedIn: 'root' })
export class PreferencesService {
  private readonly prefix = 'audio-object:';

  read<T>(key: string, fallback: T, isValid: (value: unknown) => value is T): T {
    try {
      const raw = localStorage.getItem(this.prefix + key);
      const value: unknown = raw === null ? null : JSON.parse(raw);
      return isValid(value) ? value : fallback;
    } catch {
      return fallback;
    }
  }

  write(key: string, value: unknown): void {
    try {
      localStorage.setItem(this.prefix + key, JSON.stringify(value));
    } catch {
      // Preferences are a convenience: losing them is acceptable.
    }
  }
}
