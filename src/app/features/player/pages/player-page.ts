import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { AppearanceService } from '../../../core/services/appearance.service';
import { NotificationService } from '../../../core/services/notification.service';
import { clock, spokenTime, trackWord } from '../../../core/utils/format';
import { Pill } from '../../../shared/components/pill';
import { CollectionService } from '../../discover/services/collection.service';
import { PreviewPlayerService } from '../../discover/services/preview-player.service';
import { DiscoverSection } from '../../discover/components/discover-section';
import { DiscSection } from '../../disc-story/components/disc-section';
import { StationsSection } from '../../disc-story/components/stations-section';
import { EqCompact } from '../../equalizer/components/eq-compact';
import { EqGallery } from '../../equalizer/components/eq-gallery';
import { AddAudio } from '../../library/components/add-audio';
import { DropZone } from '../../library/components/drop-zone';
import { LibraryList } from '../../library/components/library-list';
import { LibraryTable } from '../../library/components/library-table';
import { MusicLibraryService } from '../../library/services/music-library.service';
import { Disc, DiscState } from '../components/disc';
import { Transport } from '../components/transport';
import { Volume } from '../components/volume';
import { AudioPlayerService } from '../services/audio-player.service';
import { PlaybackService } from '../services/playback.service';

/** Composes the page and connects presentational components to the services. */
@Component({
  selector: 'app-player-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AddAudio,
    Disc,
    DiscSection,
    DiscoverSection,
    DropZone,
    EqCompact,
    EqGallery,
    LibraryList,
    LibraryTable,
    Pill,
    StationsSection,
    Transport,
    Volume,
  ],
  host: { '(window:resize)': 'measure()' },
  templateUrl: './player-page.html',
  styleUrl: './player-page.scss',
})
export class PlayerPage {
  protected readonly player = inject(AudioPlayerService);
  protected readonly playback = inject(PlaybackService);
  protected readonly library = inject(MusicLibraryService);
  protected readonly appearance = inject(AppearanceService);
  private readonly notifications = inject(NotificationService);
  protected readonly preview = inject(PreviewPlayerService);
  private readonly collection = inject(CollectionService);
  protected readonly mixCount = computed(() => this.collection.items().length);

  private readonly first = viewChild.required<ElementRef<HTMLElement>>('first');
  private readonly columnWidth = signal(0);
  protected readonly gridSpec = computed(() => `12 columns of ${this.columnWidth()} · gutter 20 · margin 20`);

  protected readonly discState = computed((): DiscState => {
    if (this.preview.song()) return this.preview.duration() ? 'ready' : 'loading';
    if (this.playback.lidOpen()) return 'lidOpen';
    if (this.playback.discLoading()) return 'loading';
    if (!this.player.track()) return 'empty';
    return this.player.status() === 'loading' && this.player.currentTime() === 0 ? 'loading' : 'ready';
  });

  // While a store preview plays, the disc and the figures follow it.
  protected readonly discTime = computed(() => (this.preview.song() ? this.preview.time() : this.player.currentTime()));
  protected readonly discDuration = computed(() =>
    this.preview.song() ? this.preview.duration() : this.player.duration(),
  );
  protected readonly time = computed(() => `${clock(this.discTime())} / ${clock(this.discDuration())}`);
  protected readonly remaining = computed(() => {
    if (this.preview.song()) return `${spokenTime(this.discDuration() - this.discTime())} of preview left`;
    if (this.player.status() === 'loading') return 'Loading audio…';
    return `${spokenTime(this.player.remaining())} remaining`;
  });
  protected readonly position = computed(() => {
    const n = this.playback.trackNumber();
    return n ? `track ${trackWord(n)}` : '';
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    // The sticky offset of the first screen depends on its rendered height.
    afterNextRender(() => {
      const el = this.first().nativeElement;
      const observer = new ResizeObserver(() => el.style.setProperty('--first-height', `${el.offsetHeight}px`));
      observer.observe(el);
      destroyRef.onDestroy(() => observer.disconnect());
    });
    void this.library.init();
    this.measure();
    effect(() => {
      const message = this.player.error();
      if (message) untracked(() => this.notifications.error(message));
    });
  }

  protected toggle(): void {
    if (this.preview.song()) this.preview.stop();
    else this.playback.toggle();
  }

  protected skip(step: 'previous' | 'next' | 'stop'): void {
    this.preview.stop();
    this.playback[step]();
  }

  protected measure(): void {
    this.columnWidth.set(Math.floor((document.documentElement.clientWidth - 2 * 20 - 11 * 20) / 12));
  }
}
