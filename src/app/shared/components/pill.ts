import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/** Outlined toggle button. `pressed` is left undefined for plain actions. */
@Component({
  selector: 'app-pill',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<button
    type="button"
    [class.on]="pressed() || filled()"
    [attr.aria-pressed]="pressed() ?? null"
    (click)="press.emit()"
  >
    {{ label() }}
  </button>`,
  styles: `
    @use 'mixins' as m;

    button {
      @include m.button-reset;
      @include m.focus-ring;
      @include m.hit-area(8px, 0px);
      min-width: var(--pill-width);
      height: var(--control-size);
      padding-inline: 12px;
      border: 1px solid var(--ink);
      border-radius: var(--radius-pill);
      text-align: center;
      white-space: nowrap;
      transition:
        background var(--motion-fast),
        color var(--motion-fast);

      &:hover,
      &.on {
        background: var(--ink);
        color: var(--paper);
      }

      &.on:hover {
        opacity: 0.8;
      }
    }
  `,
})
export class Pill {
  readonly label = input.required<string>();
  readonly pressed = input<boolean>();
  /** Drawn solid without being a toggle: the main action of a group. */
  readonly filled = input(false);
  readonly press = output<void>();
}
