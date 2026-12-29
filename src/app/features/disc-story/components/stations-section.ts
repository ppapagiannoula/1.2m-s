import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { STATION_COUNT, clock } from '../../../core/utils/format';
import { SectionHeading } from '../../../shared/components/section-heading';
import { Disc, DiscState } from '../../player/components/disc';
import { AudioPlayerService } from '../../player/services/audio-player.service';
import { PlaybackService } from '../../player/services/playback.service';

/** Stations in each part: six equal parts of the side. */
const PART = 4;

/** Section 03: the current track in six equal parts, one disc each. Each disc works like the main one. */
@Component({
  selector: 'app-stations-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Disc, SectionHeading],
  template: `
    <app-section-heading number="03" title="Stations" />
    <ul>
      @for (n of marks; track n) {
        <li [class.current]="current() === n" [attr.aria-current]="current() === n ? 'true' : null">
          <button
            type="button"
            class="link"
            [disabled]="!player.track()"
            [attr.aria-label]="'Play station ' + n + ', ' + clock(time(n - part)) + ' to ' + clock(time(n))"
            (click)="play(n)"
          >
            <span class="label">
              @if (current() === n) {
                <span class="dot" aria-hidden="true"></span>
              }
              Station {{ n < 10 ? '0' + n : n }}</span
            >
            <span>{{ clock(time(n)) }}</span>
          </button>
          <app-disc
            [time]="time(n)"
            [duration]="player.duration()"
            [discNumber]="playback.trackNumber() || 1"
            [state]="state(n)"
            [interactive]="true"
            [outline]="true"
            (station)="playback.seekStation($event)"
            (lid)="toggleLid(n)"
          />
        </li>
      }
    </ul>
    <p class="swipe-hint only-mobile">
      Swipe through the stations <span class="arrow right" aria-hidden="true">↓</span>
    </p>
  `,
  styles: `
    @use 'mixins' as m;

    :host {
      display: block;
    }

    ul {
      @include m.page-grid;
      @include m.swipe-row(min(330px, 100vw - 2 * var(--margin)));
      margin-top: var(--rule-gap);

      @include m.until(m.$tablet) {
        padding-bottom: 6px; // The lowest bead hangs below the drawing.
        margin-bottom: -6px;
      }

      @include m.from(m.$tablet) {
        row-gap: 72px;
      }
    }

    li {
      grid-column: span 4;
    }

    app-disc {
      margin-top: 12px;
    }

    button {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
    }

    .current button {
      font-weight: var(--font-medium);
    }
  `,
})
export class StationsSection {
  protected readonly player = inject(AudioPlayerService);
  protected readonly playback = inject(PlaybackService);
  protected readonly marks = [4, 8, 12, 16, 20, 24];
  protected readonly clock = clock;
  protected readonly part = PART;

  /** The part that is playing, or paused part-way through. Named by its last station. */
  protected readonly current = computed(() => {
    const duration = this.player.duration();
    const time = this.player.currentTime();
    if (!this.player.track() || !duration || (!time && !this.player.isPlaying())) return null;
    // A quarter second of slack: a seek can land just short of where it was sent.
    const index = Math.floor(((time + 0.25) / duration) * this.marks.length);
    return this.marks[Math.min(index, this.marks.length - 1)];
  });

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
    this.playback.playFrom(this.time(station - PART));
  }
}
