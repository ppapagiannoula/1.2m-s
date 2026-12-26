import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { PlaybackService } from '../../player/services/playback.service';
import { MusicLibraryService } from '../services/music-library.service';

/** Accepts MP3 files dropped anywhere on the page. */
@Component({
  selector: 'app-drop-zone',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:dragenter)': 'onEnter($event)',
    '(window:dragover)': 'onOver($event)',
    '(window:dragleave)': 'onLeave($event)',
    '(window:drop)': 'onDrop($event)',
  },
  template: `@if (active()) {
    <div aria-hidden="true">Drop MP3 files to add them. They stay in your browser.</div>
  }`,
  styles: `
    div {
      position: fixed;
      inset: var(--margin);
      z-index: var(--layer-drop);
      display: grid;
      place-items: center;
      border: 1px dashed var(--ink);
      background: color-mix(in srgb, var(--paper) 92%, transparent);
      pointer-events: none;
    }
  `,
})
export class DropZone {
  private readonly library = inject(MusicLibraryService);
  private readonly playback = inject(PlaybackService);
  protected readonly active = signal(false);

  protected onEnter(event: DragEvent): void {
    if (this.hasFiles(event)) this.active.set(true);
  }

  protected onOver(event: DragEvent): void {
    if (!this.hasFiles(event)) return;
    event.preventDefault(); // Required for drop to fire.
  }

  protected onLeave(event: DragEvent): void {
    // No related target means the pointer left the window.
    if (!event.relatedTarget) this.active.set(false);
  }

  protected onDrop(event: DragEvent): void {
    if (!this.hasFiles(event)) return;
    event.preventDefault();
    this.active.set(false);
    void this.library
      .importFiles([...(event.dataTransfer?.files ?? [])])
      .then(({ added }) => added.length && this.playback.cue(added[0].id));
  }

  private hasFiles(event: DragEvent): boolean {
    return event.dataTransfer?.types.includes('Files') ?? false;
  }
}
