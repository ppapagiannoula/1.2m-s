import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { STATION_COUNT, perStation, roman, shortClock } from '../../../core/utils/format';
import { CollectionService } from '../../discover/services/collection.service';
import { SectionHeading } from '../../../shared/components/section-heading';
import { AudioPlayerService } from '../../player/services/audio-player.service';
import { PlaybackService } from '../../player/services/playback.service';
import { MusicLibraryService } from '../services/music-library.service';

/** Section 04: the full library with queue controls. */
@Component({
  selector: 'app-library-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SectionHeading],
  templateUrl: './library-table.html',
  styleUrl: './library-table.scss',
})
export class LibraryTable {
  protected readonly library = inject(MusicLibraryService);
  protected readonly player = inject(AudioPlayerService);
  protected readonly playback = inject(PlaybackService);
  protected readonly collection = inject(CollectionService);
  protected readonly stations = STATION_COUNT;
  /** Phones have no room for a source in each row. */
  protected readonly sources = computed(() => [...new Set(this.library.tracks().map((t) => t.source))].join(', '));
  protected readonly roman = roman;
  protected readonly shortClock = shortClock;
  protected readonly perStation = perStation;
}
