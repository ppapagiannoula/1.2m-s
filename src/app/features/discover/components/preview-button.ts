import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { CatalogSong } from '../models/catalog';
import { PreviewPlayerService } from '../services/preview-player.service';

/** Album artwork that doubles as the 30-second preview control. */
@Component({
  selector: 'app-preview-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      [class]="state()"
      [disabled]="!song().previewUrl"
      [attr.aria-label]="label()"
      [attr.title]="song().previewUrl ? null : 'No preview available'"
      [style.--progress]="state() === 'idle' ? 0 : preview.progress()"
      (click)="preview.toggle(song())"
    >
      @if (song().artworkUrl) {
        <img [src]="song().artworkUrl" alt="" width="48" height="48" loading="lazy" />
      }
      @if (song().previewUrl) {
        <span class="badge" aria-hidden="true"></span>
      }
    </button>
  `,
  styleUrl: './preview-button.scss',
})
export class PreviewButton {
  readonly song = input.required<CatalogSong>();
  protected readonly preview = inject(PreviewPlayerService);

  protected readonly state = computed(() => (this.preview.songId() === this.song().id ? this.preview.state() : 'idle'));

  protected readonly label = computed(() => {
    const { title, previewUrl } = this.song();
    if (!previewUrl) return `No preview for ${title}`;
    const state = this.state();
    if (state === 'error') return `Preview of ${title} failed. Try again`;
    return state === 'idle' ? `Play preview of ${title}` : `Stop preview of ${title}`;
  });
}
