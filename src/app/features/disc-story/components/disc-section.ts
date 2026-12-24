import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { STATION_COUNT, perStation } from '../../../core/utils/format';
import { SectionHeading } from '../../../shared/components/section-heading';
import { AudioPlayerService } from '../../player/services/audio-player.service';

/** Section 02: notes, the technical drawing and the disc's figures. */
@Component({
  selector: 'app-disc-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SectionHeading],
  template: `
    <app-section-heading number="02" title="The disc" />
    <div class="body">
      <div class="notes">
        <h3 class="label from-tablet">Notes</h3>
        <p>
          A compact disc is read from the inside out, along one spiral. The player keeps the track moving under the
          laser at 1.2 metres per second, so the disc turns fast at the start and slows down towards the edge.
        </p>
        <p>
          Twenty-four beads divide the side into stations of equal time.
          <span class="from-tablet">Filled beads are time that has passed.</span> Click a bead to move there.
        </p>
        <p class="from-tablet">The lid sits over the disc. When it opens it folds up around its latch.</p>
      </div>
      <div
        class="drawing"
        role="img"
        aria-label="Technical drawing of a compact disc: 120 mm across, 15 mm centre hole, 24 stations, read from the inside out"
      ></div>
      <dl>
        @for (row of figures(); track row[0]) {
          <div>
            <dt class="label">{{ row[0] }}</dt>
            <dd>{{ row[1] }}</dd>
          </div>
        }
      </dl>
    </div>
  `,
  styleUrl: './disc-section.scss',
})
export class DiscSection {
  private readonly player = inject(AudioPlayerService);
  protected readonly figures = computed((): readonly (readonly [string, string])[] => [
    ['Diameter', '120 mm'],
    ['Centre hole', '15 mm'],
    ['Reading speed', '1.2 m/s'],
    ['Spin', '≈ 500 → 200 rpm'],
    ['Stations', String(STATION_COUNT)],
    ['Per station', perStation(this.player.duration())],
    ['CD standard', '44.1 kHz, 16 bit'],
  ]);
}
