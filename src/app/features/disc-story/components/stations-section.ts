import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AppearanceService } from '../../../core/services/appearance.service';
import { STATION_COUNT, clock } from '../../../core/utils/format';
import { SectionHeading } from '../../../shared/components/section-heading';
import { Disc } from '../../player/components/disc';
import { AudioPlayerService } from '../../player/services/audio-player.service';
import { PlaybackService } from '../../player/services/playback.service';

/** Section 03: the current track at every fourth station. */
@Component({
  selector: 'app-stations-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Disc, SectionHeading],
  template: `
    <app-section-heading number="03" title="Stations" />
    <ul>
      @for (n of marks; track n) {
        <li>
          <app-disc
            [time]="time(n)"
            [duration]="player.duration()"
            [discNumber]="playback.trackNumber() || 1"
            [construction]="appearance.grid()"
          />
          <button
            type="button"
            class="link"
            [attr.aria-label]="'Go to station ' + n + ', ' + clock(time(n))"
            (click)="playback.seekStation(n)"
          >
            <span class="label">Station {{ n < 10 ? '0' + n : n }}</span>
            <span>{{ clock(time(n)) }}</span>
          </button>
        </li>
      }
    </ul>
  `,
  styles: `
    @use 'mixins' as m;

    :host {
      display: block;
    }

    ul {
      @include m.page-grid;
      row-gap: 24px;
      margin-top: 24px;

      @include m.from(m.$tablet) {
        margin-top: var(--rule-gap);
      }
    }

    li {
      grid-column: span 2;

      @include m.from(m.$tablet) {
        grid-column: span 4;
      }

      @include m.from(m.$desktop) {
        grid-column: span 2;
      }
    }

    button {
      display: flex;
      flex-direction: column;
      margin-top: var(--unit);
    }
  `,
})
export class StationsSection {
  protected readonly player = inject(AudioPlayerService);
  protected readonly playback = inject(PlaybackService);
  protected readonly appearance = inject(AppearanceService);
  protected readonly marks = [4, 8, 12, 16, 20, 24];
  protected readonly clock = clock;

  protected time(station: number): number {
    return (station / STATION_COUNT) * this.player.duration();
  }
}
