import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AppearanceService } from './core/services/appearance.service';
import { PlaybackService } from './features/player/services/playback.service';
import { GridOverlay } from './shared/components/grid-overlay';
import { Toast } from './shared/components/toast';

const INTERACTIVE = 'a, button, input, textarea, select, dialog, [tabindex]';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, GridOverlay, Toast],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:keydown)': 'onKey($event)' },
  template: `
    <router-outlet />
    @if (appearance.grid()) {
      <app-grid-overlay />
    }
    <app-toast />
  `,
})
export class App {
  protected readonly appearance = inject(AppearanceService);
  private readonly playback = inject(PlaybackService);

  /** Ctrl+G shows the grid; Space plays or pauses when nothing else has focus. */
  protected onKey(event: KeyboardEvent): void {
    if (event.ctrlKey && event.key.toLowerCase() === 'g') {
      event.preventDefault();
      this.appearance.toggleGrid();
    } else if (event.code === 'Space' && !event.repeat && !(event.target as Element).closest?.(INTERACTIVE)) {
      event.preventDefault();
      this.playback.toggle();
    }
  }
}
