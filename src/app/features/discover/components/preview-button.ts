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
      (click)="preview.toggle(song())"
    >
      @if (song().artworkUrl) {
        <img [src]="song().artworkUrl" alt="" width="36" height="36" loading="lazy" />
      }
      @if (song().previewUrl) {
        <svg viewBox="0 0 36 36" aria-hidden="true">
          @if (state() === 'playing') {
            <circle class="ring" cx="18" cy="18" r="14.5" opacity="0.35" />
            <circle class="ring" cx="18" cy="18" r="11" opacity="0.7" />
          }
          <circle class="dot" cx="18" cy="18" r="7" />
          @if (state() === 'playing' || state() === 'loading') {
            <path class="glyph" d="M16 15.5v5M20 15.5v5" />
          } @else {
            <path class="glyph play" d="M16.5 15.2 20.5 18l-4 2.8z" />
          }
        </svg>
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
