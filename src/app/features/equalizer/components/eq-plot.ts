import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { BANDS, EqSettings, GAIN_STEP, MAX_GAIN } from '../data/presets';

export interface EqChange {
  /** null is the preamp. */
  readonly band: number | null;
  readonly db: number;
}

/** First column and spacing: eleven columns with the preamp, ten without. */
const WITH_PREAMP = { start: 7, step: 44.1 };
const BANDS_ONLY = { start: -27, step: 47.5 };
const ZERO_Y = 100.5;
const LEVELS = [12, 9, 6, 3, 0, -3, -6, -9, -12];
const yFor = (db: number) => ZERO_Y - db * 4;
const label = (hz: number) => (hz >= 1000 ? `${hz / 1000}k` : String(hz));
export const signed = (db: number) => (db > 0 ? `+${db}` : String(db).replace('-', '−'));

/** Bead plot of the preamp and ten bands. Each bead is 3 dB; the centre row is 0. */
@Component({
  selector: 'app-eq-plot',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './eq-plot.html',
  styleUrl: './eq-plot.scss',
})
export class EqPlot {
  readonly settings = input.required<EqSettings>();
  readonly editable = input(false);
  readonly curve = input(false);
  /** Draws the preamp as a column of its own. Otherwise it only starts the curve. */
  readonly preamp = input(false);
  readonly change = output<EqChange>();

  private readonly all = computed(() => {
    const { preamp, gains } = this.settings();
    const { start, step } = this.preamp() ? WITH_PREAMP : BANDS_ONLY;
    return [preamp, ...gains].map((db, i) => {
      const steps = Math.round(db / GAIN_STEP);
      return {
        band: i === 0 ? null : i - 1,
        name: i === 0 ? 'pre' : label(BANDS[i - 1]),
        db,
        text: signed(db),
        x: start + i * step,
        beads: LEVELS.map((level) => {
          const k = level / GAIN_STEP;
          const on = k === 0 || (k > 0 ? k <= steps : k >= steps && steps < 0);
          return { level, y: yFor(level), on, r: k === 0 ? 4.5 : on ? 4 : 3.5 };
        }),
      };
    });
  });

  protected readonly columns = computed(() => (this.preamp() ? this.all() : this.all().slice(1)));

  /** Smooth line through the column values (Catmull-Rom as cubic Béziers). */
  protected readonly path = computed(() => {
    const p = this.all().map((c) => [c.x, yFor(c.db)]);
    return p.slice(1).reduce((d, end, i) => {
      const [a, b, after] = [p[i - 1] ?? p[i], p[i], p[i + 2] ?? end];
      const c1 = [b[0] + (end[0] - a[0]) / 6, b[1] + (end[1] - a[1]) / 6];
      const c2 = [end[0] - (after[0] - b[0]) / 6, end[1] - (after[1] - b[1]) / 6];
      return `${d} C${c1} ${c2} ${end}`;
    }, `M${p[0]}`);
  });

  protected readonly points = computed(() => this.all().map((c) => ({ x: c.x, y: yFor(c.db) })));

  protected set(band: number | null, db: number): void {
    if (this.editable()) this.change.emit({ band, db: Math.max(-MAX_GAIN, Math.min(MAX_GAIN, db)) });
  }

  protected onKey(event: KeyboardEvent, band: number | null, db: number): void {
    const target: Record<string, number> = {
      ArrowUp: db + 1,
      ArrowRight: db + 1,
      ArrowDown: db - 1,
      ArrowLeft: db - 1,
      PageUp: db + GAIN_STEP,
      PageDown: db - GAIN_STEP,
      Home: 0,
    };
    const next = target[event.key];
    if (next === undefined) return;
    event.preventDefault();
    this.set(band, next);
  }
}
