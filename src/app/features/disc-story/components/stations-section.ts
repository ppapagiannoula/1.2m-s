import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AppearanceService } from '../../../core/services/appearance.service';
import { STATION_COUNT, clock } from '../../../core/utils/format';
import { SectionHeading } from '../../../shared/components/section-heading';
import { Disc, DiscState } from '../../player/components/disc';
import { AudioPlayerService } from '../../player/services/audio-player.service';
import { PlaybackService } from '../../player/services/playback.service';

/** Section 03: the current track at every fourth station. Each disc works like the main one. */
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
            [state]="state(n)"
            [interactive]="true"
            [construction]="appearance.grid()"
            (station)="playback.seekStation($event)"
            (lid)="toggleLid(n)"
          />
          <button
            type="button"
            class="link"
            [disabled]="!player.track()"
            [attr.aria-label]="'Play from station ' + n + ', ' + clock(time(n))"
            (click)="play(n)"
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

  /** The card whose lid was opened here. As in the design, only that disc shows it. */
  private readonly opened = signal<number | null>(null);
  private readonly baseState = computed((): DiscState => (this.player.track() ? 'ready' : 'empty'));

  protected time(station: number): number {
    return (station / STATION_COUNT) * this.player.duration();
  }

  protected state(station: number): DiscState {
    if (this.opened() !== station) return this.baseState();
    if (this.playback.lidOpen()) return 'lidOpen';
    return this.playback.discLoading() ? 'loading' : this.baseState();
  }

  /** There is one player, so this is its lid: opening stops the music, closing starts it again. */
  protected toggleLid(station: number): void {
    const moveHere = this.playback.lidOpen() && this.opened() !== station;
    this.opened.set(station);
    if (!moveHere) this.playback.toggleLid();
  }

  protected play(station: number): void {
    this.playback.playFrom(Math.min(this.time(station), this.player.duration() - 0.5));
  }
}
