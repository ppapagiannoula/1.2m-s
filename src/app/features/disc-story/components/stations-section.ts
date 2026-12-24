import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { AppearanceService } from '../../../core/services/appearance.service';
import { STATION_COUNT, clock } from '../../../core/utils/format';
import { Pill } from '../../../shared/components/pill';
import { SectionHeading } from '../../../shared/components/section-heading';
import { Disc, DiscState } from '../../player/components/disc';
import { AudioPlayerService } from '../../player/services/audio-player.service';
import { PlaybackService } from '../../player/services/playback.service';

const SPAN = 4;

/** Section 03: the track in six parts. Play one, loop it, or open the lid. */
@Component({
  selector: 'app-stations-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Disc, Pill, SectionHeading],
  template: `
    <app-section-heading number="03" title="Stations" />
    <div class="tools">
      <app-pill
        [label]="playback.lidOpen() ? 'Close lid' : 'Open lid'"
        [pressed]="playback.lidOpen()"
        (press)="playback.toggleLid()"
      />
      <p>Press a disc to play that part of the track. Loop repeats it.</p>
    </div>
    <ul>
      @for (part of parts(); track part.station) {
        <li [class.current]="part.current">
          <button
            type="button"
            class="play"
            [disabled]="!player.track()"
            [attr.aria-label]="'Play from ' + clock(part.start) + ' to ' + clock(part.end)"
            (click)="playback.playSection(part.start, part.end, false)"
          >
            <app-disc
              [time]="part.current ? player.currentTime() : part.end"
              [duration]="player.duration()"
              [discNumber]="playback.trackNumber() || 1"
              [state]="discState()"
              [construction]="appearance.grid()"
            />
          </button>
          <p class="label">
            Station {{ part.station < 10 ? '0' + part.station : part.station }}{{ part.current ? ', here' : '' }}
          </p>
          <p>{{ clock(part.start) }} – {{ clock(part.end) }}</p>
          <button
            type="button"
            class="link"
            [class.strong]="part.looping"
            [disabled]="!player.track()"
            [attr.aria-pressed]="part.looping"
            [attr.aria-label]="'Loop from ' + clock(part.start) + ' to ' + clock(part.end)"
            (click)="part.looping ? playback.stopLooping() : playback.playSection(part.start, part.end, true)"
          >
            {{ part.looping ? 'Looping ✓' : 'Loop' }}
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

    .tools {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--gutter);
      margin: 24px var(--margin) 0;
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
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      grid-column: span 2;

      @include m.from(m.$tablet) {
        grid-column: span 4;
      }

      @include m.from(m.$desktop) {
        grid-column: span 2;
      }
    }

    .play {
      @include m.button-reset;
      @include m.focus-ring;
      width: 100%;
      margin-bottom: var(--unit);
      transition: transform var(--motion-fast);

      &:hover:not(:disabled) {
        transform: scale(1.03);
      }

      &:disabled {
        cursor: default;
      }
    }

    .current .label {
      text-decoration: underline;
      text-underline-offset: 2px;
    }
  `,
})
export class StationsSection {
  protected readonly player = inject(AudioPlayerService);
  protected readonly playback = inject(PlaybackService);
  protected readonly appearance = inject(AppearanceService);
  protected readonly clock = clock;

  protected readonly discState = computed((): DiscState => {
    if (this.playback.lidOpen()) return 'lidOpen';
    if (this.playback.discLoading()) return 'loading';
    return this.player.track() ? 'ready' : 'empty';
  });

  protected readonly parts = computed(() => {
    const duration = this.player.duration();
    const now = this.player.currentTime();
    const loop = this.playback.loop();
    const started = this.player.isPlaying() || now > 0;
    return Array.from({ length: STATION_COUNT / SPAN }, (_, i) => {
      const station = (i + 1) * SPAN;
      const start = (i * SPAN * duration) / STATION_COUNT;
      const end = (station * duration) / STATION_COUNT;
      return {
        station,
        start,
        end,
        current: started && now >= start && now < end,
        looping: loop?.start === start && loop.trackId === this.player.track()?.id,
      };
    });
  });
}
