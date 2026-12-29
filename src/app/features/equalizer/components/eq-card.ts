import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { AppearanceService } from '../../../core/services/appearance.service';
import { EqSettings } from '../data/presets';
import { EqChange, EqPlot, signed } from './eq-plot';

/** One curve with its caption. Pressing it selects the curve; an editable one can also be changed. */
@Component({
  selector: 'app-eq-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EqPlot],
  template: `
    <button type="button" class="choose" [attr.aria-pressed]="active()" (click)="choose.emit()">
      <span class="caption label">
        <span class="name">{{ name() }}</span>
        @if (active()) {
          <span class="active"><span class="dot" aria-hidden="true"></span>Active</span>
        }
        <span>Preamp {{ signed(settings().preamp) }} <span class="unit">dB</span></span>
      </span>
      <span>{{ description() }}</span>
    </button>
    @if (editable()) {
      <div class="steps" role="group" aria-label="Preamp">
        <button type="button" class="link" aria-label="Lower the preamp by 1 decibel" (click)="nudge(-1)">−</button>
        <button type="button" class="link" aria-label="Raise the preamp by 1 decibel" (click)="nudge(1)">+</button>
      </div>
    }
    <app-eq-plot
      [settings]="settings()"
      [editable]="editable()"
      [curve]="appearance.grid()"
      (change)="change.emit($event)"
    />
    <ng-content />
  `,
  styleUrl: './eq-card.scss',
})
export class EqCard {
  readonly name = input.required<string>();
  readonly description = input.required<string>();
  readonly settings = input.required<EqSettings>();
  readonly active = input(false);
  readonly editable = input(false);
  readonly choose = output<void>();
  readonly change = output<EqChange>();

  protected readonly appearance = inject(AppearanceService);
  protected readonly signed = signed;

  protected nudge(step: 1 | -1): void {
    this.change.emit({ band: null, db: this.settings().preamp + step });
  }
}
