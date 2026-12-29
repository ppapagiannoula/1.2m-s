import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { counted, roman, shortClock } from '../../../core/utils/format';
import { AudioPlayerService } from '../../player/services/audio-player.service';
import { PlaybackService } from '../../player/services/playback.service';
import { ShareDisc } from '../../share/share-disc';
import { MixItem, itemArtist, itemDuration, itemTitle } from '../models/mix';
import { CollectionService } from '../services/collection.service';
import { PreviewPlayerService } from '../services/preview-player.service';
import { MusicLibraryService } from '../../library/services/music-library.service';
import { MatchSong } from './match-song';

const DRAG_TYPE = 'application/x-collection-song';

/** Your disc: reorder by dragging or with the arrows, remove, preview. */
@Component({
  selector: 'app-song-collection',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatchSong, ShareDisc],
  templateUrl: './song-collection.html',
  styleUrl: './song-collection.scss',
})
export class SongCollection {
  protected readonly collection = inject(CollectionService);
  private readonly preview = inject(PreviewPlayerService);
  private readonly library = inject(MusicLibraryService);
  protected readonly counted = counted;
  protected readonly roman = roman;
  protected readonly shortClock = shortClock;
  private readonly playback = inject(PlaybackService);
  private readonly player = inject(AudioPlayerService);
  protected readonly itemTitle = itemTitle;
  protected readonly itemArtist = itemArtist;
  protected readonly itemDuration = itemDuration;
  protected readonly dragged = signal<string | null>(null);
  protected readonly announcement = signal('');
  protected readonly matching = signal<string | null>(null);

  /** Only imported files need matching: demo and URL tracks already travel with a link. */
  protected isFile(trackId: string): boolean {
    return this.library.find(trackId)?.origin === 'file';
  }

  protected active(item: MixItem): boolean {
    if (item.kind === 'apple') return this.preview.songId() === item.song.id;
    return this.player.track()?.id === item.trackId;
  }

  /** Store songs play their preview, library tracks go on the main disc. */
  protected play(item: MixItem): void {
    if (item.kind === 'apple') void this.preview.toggle(item.song);
    else {
      this.preview.stop();
      this.playback.playTrack(item.trackId);
    }
  }

  protected move(item: MixItem, to: number): void {
    this.collection.move(item.key, to);
    this.announcement.set(`${itemTitle(item)} moved to position ${to + 1}`);
  }

  protected remove(item: MixItem): void {
    if (item.kind === 'apple' && this.preview.songId() === item.song.id) this.preview.stop();
    this.collection.remove(item.key);
    this.announcement.set(`${itemTitle(item)} removed`);
  }

  protected dragStart(event: DragEvent, key: string): void {
    if (!event.dataTransfer) return;
    // A private type, so the page's file drop zone ignores this drag.
    event.dataTransfer.setData(DRAG_TYPE, key);
    event.dataTransfer.effectAllowed = 'move';
    this.dragged.set(key);
  }

  protected dragOver(event: DragEvent): void {
    if (this.dragged() !== null) event.preventDefault();
  }

  protected drop(event: DragEvent, index: number): void {
    const key = this.dragged();
    if (key === null) return;
    event.preventDefault();
    this.collection.move(key, index);
    this.dragged.set(null);
  }
}
