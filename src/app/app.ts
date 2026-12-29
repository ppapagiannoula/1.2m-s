import { ChangeDetectionStrategy, Component, effect, inject, untracked } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AppearanceService } from './core/services/appearance.service';
import { goToSection, requestSection } from './core/utils/go-to-section';
import { PreviewPlayerService } from './features/discover/services/preview-player.service';
import { PlaybackService } from './features/player/services/playback.service';
import { PreviewBar } from './features/discover/components/preview-bar';
import { GridOverlay } from './shared/components/grid-overlay';
import { Toast } from './shared/components/toast';

const INTERACTIVE = 'a, button, input, textarea, select, dialog, [tabindex]';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, GridOverlay, Toast, PreviewBar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:keydown)': 'onKey($event)', '(click)': 'onClick($event)' },
  template: `
    <router-outlet />
    @if (appearance.grid()) {
      <app-grid-overlay />
    }
    <app-preview-bar />
    <app-toast />
  `,
})
export class App {
  protected readonly appearance = inject(AppearanceService);
  private readonly playback = inject(PlaybackService);
  private readonly preview = inject(PreviewPlayerService);

  constructor() {
    // A store preview borrows the disc, so it gives way when any lid opens.
    effect(() => {
      if (this.playback.lidOpen()) untracked(() => this.preview.stop());
    });
  }

  /** Links to a section scroll there and leave the address clean. */
  protected onClick(event: MouseEvent): void {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest('a[href^="#"]');
    if (!link) return;
    event.preventDefault();
    const id = link.getAttribute('href')!.slice(1);
    if (!goToSection(id)) requestSection(id);
  }

  /** Ctrl+G shows the grid; Space plays or pauses when nothing else has focus. */
  protected onKey(event: KeyboardEvent): void {
    if (event.ctrlKey && event.key.toLowerCase() === 'g') {
      event.preventDefault();
      this.appearance.toggleGrid();
    } else if (event.code === 'Space' && !event.repeat && !(event.target as Element).closest?.(INTERACTIVE)) {
      event.preventDefault();
      if (this.preview.song()) this.preview.stop();
      else this.playback.toggle();
    }
  }
}
