import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-section-heading',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.solid]': 'solid()' },
  template: `<h2>
      <span class="label" aria-hidden="true">{{ number() }}</span><span class="strong">{{ title() }}</span>
    </h2>
    <ng-content />`,
  styles: `
    :host {
      display: flex;
      justify-content: space-between;
      gap: var(--gutter);
      margin-inline: var(--margin);
      border-bottom: 1px solid var(--rule);
      padding-bottom: var(--unit);
    }

    :host(.solid) {
      border-color: var(--ink);
    }

    h2 {
      display: flex;

      span:first-child {
        width: 23px;
      }
    }
  `,
})
export class SectionHeading {
  readonly number = input.required<string>();
  readonly title = input.required<string>();
  readonly solid = input(false);
}
