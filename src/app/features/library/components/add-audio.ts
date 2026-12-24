import { ChangeDetectionStrategy, Component, ElementRef, inject, viewChild } from '@angular/core';
import { PlaybackService } from '../../player/services/playback.service';
import { MusicLibraryService } from '../services/music-library.service';

/** File picker, direct URL dialog and the way back to the demo audio. */
@Component({
  selector: 'app-add-audio',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './add-audio.html',
  styleUrl: './add-audio.scss',
})
export class AddAudio {
  protected readonly library = inject(MusicLibraryService);
  private readonly playback = inject(PlaybackService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected async onFiles(input: HTMLInputElement): Promise<void> {
    const files = [...(input.files ?? [])];
    input.value = ''; // Lets the same file be picked again.
    await this.library.importFiles(files);
  }

  protected openDialog(): void {
    this.dialog().nativeElement.showModal();
  }

  protected async addUrl(event: Event, input: HTMLInputElement): Promise<void> {
    event.preventDefault();
    this.dialog().nativeElement.close();
    if (await this.library.addFromUrl(input.value)) input.value = '';
  }

  protected playDemo(): void {
    const demo = this.library.tracks().find((t) => t.origin === 'sample');
    if (demo) this.playback.playTrack(demo.id);
  }
}
