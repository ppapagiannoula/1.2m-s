import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

const STEPS = 12;

/** Twelve beads in a row. Click or drag along them, or use the arrow keys. */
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
        [attr.aria-valuetext]="percent() + ' percent'"
        (keydown)="onKey($event)"
        (pointerdown)="onPointer($event)"
        (pointermove)="onPointer($event)"
      >
        @for (step of steps; track step) {
          <span [class.on]="step <= level()"></span>
        }
      </div>
      <output>{{ percent() }}</output>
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
    }

    .beads {
      @include m.focus-ring;
      @include m.hit-area(10px, 0px);
      display: flex;
      gap: 5px;
      cursor: pointer;
      touch-action: none;
    }

    span {
      @include m.bead;
      border: 1px solid color-mix(in srgb, var(--ink) 35%, transparent);

      &.on {
        border: 0;
        background: var(--ink);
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
  readonly change = output<number>();

  protected readonly steps = Array.from({ length: STEPS }, (_, i) => i + 1);
  protected readonly level = computed(() => Math.round(this.value() * STEPS));
  protected readonly percent = computed(() => Math.round(this.value() * 100));

  /** Picks the bead under the pointer, on press and while dragging. */
  protected onPointer(event: PointerEvent): void {
    const pressed = event.type === 'pointerdown';
    if (!pressed && !(event.buttons & 1)) return;
    const beads = event.currentTarget as HTMLElement;
    if (pressed) beads.setPointerCapture?.(event.pointerId);
    const box = beads.getBoundingClientRect();
    const step = Math.max(1, Math.min(STEPS, Math.ceil(((event.clientX - box.left) / box.width) * STEPS)));
    // Pressing the only lit bead again silences.
    const next = pressed && step === 1 && this.level() === 1 ? 0 : step;
    if (next !== this.level()) this.change.emit(next / STEPS);
  }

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
