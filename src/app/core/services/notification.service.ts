import { Injectable, signal } from '@angular/core';

export interface Notice {
  readonly message: string;
  readonly kind: 'info' | 'error';
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly current = signal<Notice | null>(null);
  private timer: ReturnType<typeof setTimeout> | undefined;

  readonly notice = this.current.asReadonly();

  info(message: string): void {
    this.show({ message, kind: 'info' }, 4000);
  }

  error(message: string): void {
    this.show({ message, kind: 'error' }, 8000);
  }

  dismiss(): void {
    clearTimeout(this.timer);
    this.current.set(null);
  }

  private show(notice: Notice, lifetime: number): void {
    clearTimeout(this.timer);
    this.current.set(notice);
    this.timer = setTimeout(() => this.current.set(null), lifetime);
  }
}
