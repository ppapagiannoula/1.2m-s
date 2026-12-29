import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AppearanceService } from '../../../core/services/appearance.service';
import { Pill } from '../../../shared/components/pill';

/** The Grid button. It stays in reach while the page scrolls. */
@Component({
  selector: 'app-grid-dock',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Pill],
  template: `<app-pill label="Grid" [pressed]="appearance.grid()" (press)="appearance.toggleGrid()" />`,
  styles: `
    @use 'mixins' as m;

    :host {
      @include m.page-grid;
      position: fixed;
      inset: auto 0 12px;
      z-index: calc(var(--layer-grid) + 1);
      pointer-events: none;

      @include m.from(m.$tablet) {
        bottom: 16px;
      }
    }

    app-pill {
      display: block;
      grid-column: 4;
      justify-self: end;
      width: var(--pill-width);
      border-radius: var(--radius-pill);
      background: var(--paper);
      pointer-events: auto;

      @include m.from(m.$tablet) {
        grid-column: 9;
        justify-self: start;
      }

      @include m.from(m.$desktop) {
        grid-column: 10;
      }
    }
  `,
})
export class GridDock {
  protected readonly appearance = inject(AppearanceService);
}
