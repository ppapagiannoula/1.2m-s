import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { counted, fileSize } from '../../../core/utils/format';
import { CollectionService } from '../../discover/services/collection.service';
import { PlaybackService } from '../../player/services/playback.service';
import { MusicLibraryService } from '../services/music-library.service';

/** File picker, direct URL dialog, the demo audio, and what imported files take up in the browser. */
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

  protected readonly files = this.library.importedFiles;
  private readonly bytes = computed(() => this.files().reduce((sum, t) => sum + (t.size ?? 0), 0));
  /** Bytes the browser allows this site, 0 where it does not say. */
  private readonly quota = signal(0);
  protected readonly storage = computed(() => {
    const n = this.files().length;
    const limit = this.quota() ? ` of about ${fileSize(this.quota())}` : '';
    return `${n ? counted(n, 'imported file') : 'No imported files'}, ${fileSize(this.bytes())}${limit}`;
  });

  constructor() {
    effect(() => {
      this.files(); // The allowance can change as files come and go.
      void this.measure();
    });
  }

  protected async onFiles(input: HTMLInputElement): Promise<void> {
    const files = [...(input.files ?? [])];
    input.value = ''; // Lets the same file be picked again.
    await this.playback.importFiles(files);
  }

  protected async addUrl(event: Event, input: HTMLInputElement, dialog: HTMLDialogElement): Promise<void> {
    event.preventDefault();
    dialog.close();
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
      if (track.origin === 'sample') this.collection.removeTrack(track.id);
    }
    this.library.removeDemos();
  }

  /** Asked for twice: the row opens a dialog, and the dialog calls this. */
  protected async removeFiles(): Promise<void> {
    for (const track of this.files()) {
      this.collection.removeTrack(track.id);
      await this.library.remove(track.id);
    }
  }

  private async measure(): Promise<void> {
    const estimate = await navigator.storage?.estimate?.().catch(() => undefined);
    this.quota.set(estimate?.quota ?? 0);
  }
}
