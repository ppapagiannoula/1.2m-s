import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { STATION_COUNT, clock } from '../../../core/utils/format';

export type DiscState = 'ready' | 'empty' | 'loading' | 'lidOpen';

const CX = 226.665;
const CY = 210;
// As in Figma, the bead circle sits below the disc's centre, not on it.
const BEAD_CY = 231;
const BEAD_RADIUS = 190;
const WIDTH = 453.33;
/** Width of the disc in the 1920 design. */
const DESIGN_WIDTH = 353.9;

const point = (radius: number, degrees: number, cy = CY) => {
  const a = (degrees * Math.PI) / 180;
  return { x: CX + radius * Math.sin(a), y: cy - radius * Math.cos(a) };
};

interface Station {
  readonly number: number;
  readonly x: number;
  readonly y: number;
}

/**
 * The disc as instrument. Purely presentational: it receives time and emits intent.
 * Geometry is taken from the Figma "Disc" component (453.33 x 420).
 */
@Component({
  selector: 'app-disc',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './disc.html',
  styleUrl: './disc.scss',
})
export class Disc {
  readonly time = input(0);
  readonly duration = input(0);
  readonly discNumber = input(1);
  readonly state = input<DiscState>('ready');
  readonly interactive = input(false);
  readonly construction = input(false);

  readonly station = output<number>();
  readonly lid = output<void>();

  protected readonly stations: readonly Station[] = Array.from({ length: STATION_COUNT }, (_, i) => ({
    number: i + 1,
    ...point(BEAD_RADIUS, (i * 360) / STATION_COUNT, BEAD_CY),
  }));

  protected readonly number = computed(() => String(this.discNumber()).padStart(2, '0'));
  private readonly progress = computed(() => (this.duration() > 0 ? Math.min(this.time() / this.duration(), 1) : 0));
  private readonly hasTime = computed(() => this.state() === 'ready' && this.progress() > 0);
  protected readonly filled = computed(() => {
    if (this.state() === 'lidOpen' || this.state() === 'empty') return 0;
    // The small offset keeps 9.97 -> 10 while not filling the next bead on an exact boundary.
    return Math.max(0, Math.ceil(this.progress() * STATION_COUNT - 0.05));
  });

  protected readonly head = computed(() => {
    const angle = this.progress() * 360;
    return { from: point(48, angle), to: point(126, angle) };
  });

  /** Beside the next bead; at the end of the side, above the latch. */
  protected readonly readout = computed(() => {
    if (!this.hasTime()) return null;
    if (this.progress() >= 0.999) return { text: 'End of side A', x: CX, y: 10, anchor: 'middle' };
    const next = this.stations[this.filled() % STATION_COUNT];
    const left = next.x < CX - 1;
    return {
      text: `t ${clock(this.time())}`,
      x: next.x + (left ? -14 : 14),
      y: next.y,
      anchor: left ? 'end' : 'start',
    };
  });

  /** The construction labels state radii in on-screen pixels, so they follow the rendered size. */
  private readonly width = signal(DESIGN_WIDTH);
  protected readonly radii = computed(() => {
    const px = (units: number) => Math.round((units * this.width()) / WIDTH);
    return [
      { x: 285.5, text: `${px(54)} px` },
      { x: 365.5, text: `r ${px(132)} px` },
      { x: 423.5, text: `r ${px(190)} px` },
    ];
  });

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => host.offsetWidth && this.width.set(host.offsetWidth));
      observer.observe(host);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected readonly label = computed(() => {
    const note = { ready: this.valueText(), loading: 'loading', lidOpen: 'lid open', empty: 'no disc' }[this.state()];
    return `Disc ${this.number()}, ${note}`;
  });
  protected readonly valueText = computed(() => `${clock(this.time())} of ${clock(this.duration())}`);

  protected stationTime(n: number): string {
    return clock((n / STATION_COUNT) * this.duration());
  }

  protected select(n: number): void {
    if (this.interactive() && this.state() === 'ready') this.station.emit(n);
  }

  protected onRingKey(event: KeyboardEvent): void {
    const current = this.filled();
    const target: Record<string, number> = {
      ArrowRight: current + 1,
      ArrowUp: current + 1,
      ArrowLeft: current - 1,
      ArrowDown: current - 1,
      Home: 0,
      End: STATION_COUNT,
    };
    const next = target[event.key];
    if (next === undefined) return;
    event.preventDefault();
    this.select(Math.max(0, Math.min(next, STATION_COUNT)));
  }

  protected onLidKey(event: Event): void {
    event.preventDefault();
    this.lid.emit();
  }
}
