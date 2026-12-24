import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject, signal } from '@angular/core';
import { PreferencesService } from './preferences.service';

export type Theme = 'light' | 'dark';

const isTheme = (v: unknown): v is Theme => v === 'light' || v === 'dark';

/** Theme and construction-grid view. */
@Injectable({ providedIn: 'root' })
export class AppearanceService {
  private readonly document = inject(DOCUMENT);
  private readonly preferences = inject(PreferencesService);

  readonly theme = signal<Theme>(this.preferences.read('theme', this.systemTheme(), isTheme));
  readonly grid = signal(false);

  constructor() {
    effect(() => {
      this.document.documentElement.dataset['theme'] = this.theme();
    });
  }

  toggleTheme(): void {
    this.theme.update((t) => (t === 'light' ? 'dark' : 'light'));
    this.preferences.write('theme', this.theme());
  }

  toggleGrid(): void {
    this.grid.update((on) => !on);
  }

  private systemTheme(): Theme {
    return this.document.defaultView?.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
}
