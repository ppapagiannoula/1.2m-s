import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/** Previous, play/pause, stop, next. */
@Component({
  selector: 'app-transport',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'group', 'aria-label': 'Transport' },
  template: `
    <button type="button" aria-label="Previous track" [disabled]="disabled()" (click)="previous.emit()">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle class="dot" cx="12" cy="12" r="12" />
        <circle class="ring" cx="12" cy="12" r="15.5" />
        <path d="M9.14 9.14h1.03v5.72H9.14zM14.86 9.14 10.57 12l4.29 2.86z" />
      </svg>
    </button>
    <button
      type="button"
      [attr.aria-label]="playing() ? 'Pause' : 'Play'"
      [disabled]="disabled()"
      (click)="toggle.emit()"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle class="dot" cx="12" cy="12" r="12" />
        <circle class="ring" cx="12" cy="12" r="15.5" />
        <path
          [attr.d]="
            playing() ? 'M9.71 9.14h1.72v5.72H9.71zM12.57 9.14h1.72v5.72h-1.72z' : 'M10 8.86 15.14 12 10 15.14z'
          "
        />
      </svg>
    </button>
    <button type="button" aria-label="Stop" [disabled]="disabled()" (click)="stop.emit()">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle class="dot" cx="12" cy="12" r="12" />
        <circle class="ring" cx="12" cy="12" r="15.5" />
        <path d="M9.71 9.71h4.58v4.58H9.71z" />
      </svg>
    </button>
    <button type="button" aria-label="Next track" [disabled]="disabled()" (click)="next.emit()">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle class="dot" cx="12" cy="12" r="12" />
        <circle class="ring" cx="12" cy="12" r="15.5" />
        <path d="M9.14 9.14 13.43 12l-4.29 2.86zM13.83 9.14h1.03v5.72h-1.03z" />
      </svg>
    </button>
  `,
  styles: `
    @use 'mixins' as m;

    :host {
      display: flex;
      gap: 20px;

      @include m.from(m.$tablet) {
        --size: 20px;
        gap: 19.67px;
      }
    }

    button {
      @include m.button-reset;
      @include m.focus-ring(6px);
      @include m.hit-area(7px);
      width: var(--size, var(--control-size));
      height: var(--size, var(--control-size));
      border-radius: 50%;

      &:disabled {
        opacity: var(--bead-idle-opacity);
        cursor: default;
      }
    }

    svg {
      width: 100%;
      height: 100%;
      overflow: visible;
    }

    .dot {
      fill: var(--ink);
      transform-origin: center;
      transition: transform var(--motion-fast);
    }

    path {
      fill: var(--paper);
    }

    .ring {
      fill: none;
      stroke: var(--ink);
      opacity: 0;
    }

    button:enabled:hover .ring {
      opacity: 1;
    }

    button:enabled:active .dot {
      transform: scale(0.834);
    }
  `,
})
export class Transport {
  readonly playing = input(false);
  readonly disabled = input(false);
  readonly previous = output<void>();
  readonly toggle = output<void>();
  readonly stop = output<void>();
  readonly next = output<void>();
}
