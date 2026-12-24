import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

const STEPS = 12;

/** Twelve beads plus a mute toggle. */
@Component({
  selector: 'app-volume',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 class="label">Volume</h2>
    <div class="row">
      <div
        class="beads"
        role="slider"
        tabindex="0"
        aria-label="Volume"
        aria-valuemin="0"
        aria-valuemax="100"
        [attr.aria-valuenow]="percent()"
        [attr.aria-valuetext]="muted() ? 'Muted' : percent() + ' percent'"
        (keydown)="onKey($event)"
      >
        @for (step of steps; track step) {
          <span class="step" (click)="change.emit(step / steps.length)">
            <span class="bead" [class.on]="!muted() && step <= level()"></span>
          </span>
        }
      </div>
      <output>{{ muted() ? 0 : percent() }}</output>
      <button type="button" class="link" [attr.aria-pressed]="muted()" (click)="mute.emit()">
        {{ muted() ? 'Unmute' : 'Mute' }}
      </button>
    </div>
  `,
  styles: `
    @use 'mixins' as m;

    :host {
      display: block;
    }

    .row {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-top: 3px;
      white-space: nowrap;
    }

    .beads {
      @include m.focus-ring;
      display: flex;
    }

    .step {
      padding: 2px 2.5px;
      cursor: pointer;

      &:first-child {
        padding-left: 0;
      }
    }

    .bead {
      @include m.bead;
      @include m.bead-empty;

      &.on {
        @include m.bead-filled;
        border: 0;
        opacity: 1;
      }
    }

    output {
      min-width: 3ch;
    }
  `,
})
export class Volume {
  /** 0..1 */
  readonly value = input.required<number>();
  readonly muted = input(false);
  readonly change = output<number>();
  readonly mute = output<void>();

  protected readonly steps = Array.from({ length: STEPS }, (_, i) => i + 1);
  protected readonly level = computed(() => Math.round(this.value() * STEPS));
  protected readonly percent = computed(() => Math.round(this.value() * 100));

  protected onKey(event: KeyboardEvent): void {
    const target: Record<string, number> = {
      ArrowRight: this.level() + 1,
      ArrowUp: this.level() + 1,
      ArrowLeft: this.level() - 1,
      ArrowDown: this.level() - 1,
      Home: 0,
      End: STEPS,
    };
    const next = target[event.key];
    if (next === undefined) return;
    event.preventDefault();
    this.change.emit(Math.max(0, Math.min(next, STEPS)) / STEPS);
  }
}
