import { ChangeDetectionStrategy, Component, ElementRef, inject, viewChild } from '@angular/core';
import { trackKey } from '../../discover/models/mix';
import { CollectionService } from '../../discover/services/collection.service';
import { PlaybackService } from '../../player/services/playback.service';
import { MusicLibraryService } from '../services/music-library.service';

/** File picker, direct URL dialog and the demo audio, which can be added and removed. */
@Component({
  selector: 'app-add-audio',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './add-audio.html',
  styleUrl: './add-audio.scss',
})
export class AddAudio {
  protected readonly library = inject(MusicLibraryService);
  private readonly playback = inject(PlaybackService);
  private readonly collection = inject(CollectionService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected async onFiles(input: HTMLInputElement): Promise<void> {
    const files = [...(input.files ?? [])];
    input.value = ''; // Lets the same file be picked again.
    const { added } = await this.library.importFiles(files);
    if (added.length) this.playback.cue(added[0].id);
  }

  protected openDialog(): void {
    this.dialog().nativeElement.showModal();
  }

  protected async addUrl(event: Event, input: HTMLInputElement): Promise<void> {
    event.preventDefault();
    this.dialog().nativeElement.close();
    const track = await this.library.addFromUrl(input.value);
    if (!track) return;
    this.playback.cue(track.id);
    input.value = '';
  }

  protected async toggleDemos(): Promise<void> {
    if (!this.library.hasDemos()) {
      await this.library.addDemos();
      return;
    }
    // Take them off the visitor's disc too: they could no longer be played from it.
    for (const track of this.library.tracks()) {
      if (track.origin === 'sample') this.collection.remove(trackKey(track.id));
    }
    this.library.removeDemos();
  }
}
