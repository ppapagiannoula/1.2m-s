import { ChangeDetectionStrategy, Component } from '@angular/core';

/** The design's construction columns, drawn over the page (Ctrl+G). */
@Component({
  selector: 'app-grid-overlay',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `@for (column of columns; track column) {
    <div [class.from-tablet]="column > 4">
      <span>{{ column < 10 ? '0' + column : column }}</span>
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
      border: 1px solid color-mix(in srgb, var(--accent) 70%, transparent);
      background: color-mix(in srgb, var(--accent) 6%, transparent);
    }

    span {
      @include m.text-spec;
      display: block;
      padding: 4px 3px;
    }
  `,
})
export class GridOverlay {
  protected readonly columns = Array.from({ length: 12 }, (_, i) => i + 1);
}
