import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AppearanceService } from '../../core/services/appearance.service';

/** The Figma "Mark": a 12px disc with a 3.2px hole. Switches between light and dark. */
@Component({
  selector: 'app-theme-toggle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<button
    type="button"
    [attr.aria-label]="appearance.theme() === 'dark' ? 'Use light theme' : 'Use dark theme'"
    (click)="appearance.toggleTheme()"
  ></button>`,
  styles: `
    @use 'mixins' as m;

    :host {
      display: block;
    }

    button {
      @include m.button-reset;
      @include m.focus-ring(4px);
      @include m.hit-area(10px);
      @include m.mark;
    }
  `,
})
export class ThemeToggle {
  protected readonly appearance = inject(AppearanceService);
}
