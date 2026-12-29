import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject, signal } from '@angular/core';
import { PreferencesService } from './preferences.service';

export type Theme = 'light' | 'dark';

const isTheme = (v: unknown): v is Theme => v === 'light' || v === 'dark';

/** Theme (light until the visitor changes it) and construction-grid view. */
@Injectable({ providedIn: 'root' })
export class AppearanceService {
  private readonly document = inject(DOCUMENT);
  private readonly preferences = inject(PreferencesService);

  readonly theme = signal<Theme>(this.preferences.read<Theme>('theme', 'light', isTheme));
  readonly grid = signal(false);

  constructor() {
    effect(() => {
      const theme = this.theme();
      this.document.documentElement.dataset['theme'] = theme;
      // The tab icon is the theme button's mark, so it changes with it.
      this.document.querySelector('link[rel=icon]')?.setAttribute('href', `icons/favicon-${theme}.svg`);
    });
  }

  toggleTheme(): void {
    this.theme.update((t) => (t === 'light' ? 'dark' : 'light'));
    this.preferences.write('theme', this.theme());
  }

  toggleGrid(): void {
    this.grid.update((on) => !on);
  }
}
