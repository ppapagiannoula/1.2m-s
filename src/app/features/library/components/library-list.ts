import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { roman, shortClock } from '../../../core/utils/format';
import { AudioPlayerService } from '../../player/services/audio-player.service';
import { PlaybackService } from '../../player/services/playback.service';
import { MusicLibraryService } from '../services/music-library.service';

/** The compact list on the first screen. */
@Component({
  selector: 'app-library-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 class="label">{{ title() }}</h2>
    @if (library.isLoading()) {
      <p class="message">Loading the library…</p>
    } @else if (!library.tracks().length) {
      <p class="message">No tracks yet. Load audio files or drop MP3s here.</p>
    } @else {
      <ol>
        @for (track of library.tracks(); track track.id; let i = $index) {
          <li>
            <button
              type="button"
              [attr.aria-current]="player.track()?.id === track.id ? 'true' : null"
              (click)="playback.playTrack(track.id)"
            >
              <span>{{ roman(i + 1) }}</span>
              <span class="marker" aria-hidden="true"></span>
              <span class="title">{{ track.title }}</span>
              <span class="time">{{ shortClock(track.duration) }}</span>
            </button>
          </li>
        }
      </ol>
    }
  `,
  styleUrl: './library-list.scss',
})
export class LibraryList {
  protected readonly library = inject(MusicLibraryService);
  protected readonly player = inject(AudioPlayerService);
  protected readonly playback = inject(PlaybackService);
  protected readonly roman = roman;
  protected readonly shortClock = shortClock;
  protected readonly title = computed(() => {
    const albums = new Set(this.library.tracks().map((t) => t.album));
    return albums.size === 1 ? `Library, ${[...albums][0]}` : 'Library';
  });
}
