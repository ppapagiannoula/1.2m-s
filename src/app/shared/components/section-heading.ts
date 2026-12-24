import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-section-heading',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<h2>
    <span aria-hidden="true">{{ number() }}</span
    ><span>{{ title() }}</span>
  </h2>`,
  styles: `
    :host {
      display: block;
      margin-inline: var(--margin);
      border-bottom: 1px solid var(--rule);
      padding-bottom: var(--unit);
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
}
