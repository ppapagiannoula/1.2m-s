import { DestroyRef } from '@angular/core';

/** Reports an element's size now and whenever it changes, until the owner is destroyed. */
export function observeSize(element: HTMLElement, owner: DestroyRef, report: (element: HTMLElement) => void): void {
  if (typeof ResizeObserver === 'undefined') return;
  const observer = new ResizeObserver(() => report(element));
  observer.observe(element);
  owner.onDestroy(() => observer.disconnect());
}
