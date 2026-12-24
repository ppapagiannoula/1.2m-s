import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { STATION_COUNT, clock } from '../../../core/utils/format';

export type DiscState = 'ready' | 'empty' | 'loading' | 'lidOpen';

const CX = 226.665;
const CY = 210;
const BEAD_RADIUS = 169;

const point = (radius: number, degrees: number) => {
  const a = (degrees * Math.PI) / 180;
  return { x: CX + radius * Math.sin(a), y: CY - radius * Math.cos(a) };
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
    ...point(BEAD_RADIUS, (i * 360) / STATION_COUNT),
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

  protected readonly readout = computed(() => {
    if (!this.hasTime()) return null;
    const ended = this.progress() >= 0.999;
    const angle = this.progress() * 360;
    const at = point(212, angle);
    const side = Math.sin((angle * Math.PI) / 180);
    return {
      text: ended ? 'End of side A' : `t ${clock(this.time())}`,
      x: at.x,
      y: Math.max(at.y, 10),
      anchor: side > 0.15 ? 'start' : side < -0.15 ? 'end' : 'middle',
    };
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
