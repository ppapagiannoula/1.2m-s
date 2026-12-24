import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-toast',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="region" role="status" aria-live="polite">
    @if (notifications.notice(); as notice) {
      <div class="toast" [class.error]="notice.kind === 'error'">
        <p>{{ notice.message }}</p>
        <button type="button" class="link" (click)="notifications.dismiss()">Close</button>
      </div>
    }
  </div>`,
  styles: `
    .region {
      position: fixed;
      z-index: var(--layer-notice);
      top: 48px;
      right: var(--margin);
      max-width: min(360px, calc(100vw - 2 * var(--margin)));
    }

    .toast {
      display: flex;
      gap: var(--gutter);
      padding: var(--unit) 16px;
      border: 1px solid var(--ink);
      background: var(--paper);
      box-shadow: var(--elevation);
    }

    .error p::before {
      content: '! ';
      font-weight: var(--font-medium);
      color: var(--accent);
    }
  `,
})
export class Toast {
  protected readonly notifications = inject(NotificationService);
}
