import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PreviewPlayerService } from '../services/preview-player.service';

/**
 * Shown while a preview plays, from anywhere in the app. It carries what Apple asks to keep next to
 * a preview: the official badge (one per view, unaltered, at least 30px high) and the credit.
 */
@Component({
  selector: 'app-preview-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (preview.song(); as song) {
      <aside aria-label="Now previewing" [style.--progress]="preview.progress()">
        <div class="text">
          <p class="strong">{{ song.title }}</p>
          <p>{{ song.artist }}</p>
          <p class="credit">Preview provided courtesy of iTunes</p>
        </div>
        <button type="button" class="link" (click)="preview.stop()">Stop</button>
        @if (song.storeUrl) {
          <a class="badge" target="_blank" rel="noopener noreferrer" [href]="song.storeUrl">
            <img src="badges/listen-on-apple-music.svg" alt="Listen on Apple Music" height="34" />
          </a>
        }
      </aside>
    }
  `,
  styles: `
    @use 'mixins' as m;

    aside {
      position: fixed;
      z-index: var(--layer-notice);
      right: var(--margin);
      bottom: var(--margin);
      display: flex;
      align-items: center;
      gap: var(--gutter);
      max-width: calc(100vw - 2 * var(--margin));
      padding: var(--unit) var(--unit) var(--unit) 16px;
      border: 1px solid var(--ink);
      background: var(--paper);
      animation: rise var(--motion-lid);

      &::before {
        content: '';
        position: absolute;
        top: -1px;
        left: 0;
        width: calc(var(--progress) * 100%);
        height: 2px;
        background: var(--ink);
      }
    }

    .text {
      min-width: 0;

      p {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }

    .credit {
      opacity: 0.65;
    }

    .badge {
      @include m.focus-ring;
      flex: none;
      padding: 4px; // Clear space: a tenth of the badge height or more.

      img {
        display: block;
        width: auto;
        height: 34px;
      }
    }

    @keyframes rise {
      from {
        opacity: 0;
        transform: translateY(8px);
      }
    }
  `,
})
export class PreviewBar {
  protected readonly preview = inject(PreviewPlayerService);
}
