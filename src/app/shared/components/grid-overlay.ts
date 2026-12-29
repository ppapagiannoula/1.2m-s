import { ChangeDetectionStrategy, Component } from '@angular/core';

/** The design's construction columns, drawn over the page (Ctrl+G). */
@Component({
  selector: 'app-grid-overlay',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `@for (column of columns; track column) {
    <div [class.from-tablet]="column > 4">
      <span class="label">{{ column < 10 ? '0' + column : column }}</span>
    </div>
  }`,
  styles: `
    @use 'mixins' as m;

    :host {
      @include m.page-grid;
      position: fixed;
      inset: 0;
      z-index: var(--layer-grid);
      pointer-events: none;
    }

    div {
      padding: 6px 5px;
      color: var(--accent);
      border: 1px solid color-mix(in srgb, var(--accent) 60%, transparent);
      border-block: 0;
      background: color-mix(in srgb, var(--accent) 6%, transparent);
    }
  `,
})
export class GridOverlay {
  protected readonly columns = Array.from({ length: 12 }, (_, i) => i + 1);
}
