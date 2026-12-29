import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { AppearanceService } from '../../../core/services/appearance.service';
import { CUSTOM_ID } from '../data/presets';
import { EqualizerService } from '../services/equalizer.service';
import { EqChange, EqPlot } from './eq-plot';

/** The mobile first-screen equalizer: preset names over one plot. */
@Component({
  selector: 'app-eq-compact',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EqPlot],
  template: `
    <h2 class="label">Equalizer</h2>
    <div class="names" role="group" aria-label="Sound mode">
      @for (preset of presets(); track preset.id) {
        <button
          type="button"
          [attr.aria-pressed]="equalizer.presetId() === preset.id"
          (click)="equalizer.select(preset.id)"
        >
          {{ preset.name }}
        </button>
      }
    </div>
    <app-eq-plot
      [settings]="equalizer.settings()"
      [editable]="true"
      [preamp]="true"
      [curve]="appearance.grid()"
      (change)="edit($event)"
    />
  `,
  styles: `
    @use 'mixins' as m;

    :host {
      display: block;
    }

    .names {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      column-gap: 8px;
      margin-bottom: 12px;
    }

    button {
      @include m.button-reset;
      @include m.focus-ring;
      padding-block: 4px;

      &[aria-pressed='true'] {
        font-weight: var(--font-medium);
        text-decoration: underline;
        text-underline-offset: 3px;
      }
    }
  `,
})
export class EqCompact {
  protected readonly equalizer = inject(EqualizerService);
  protected readonly appearance = inject(AppearanceService);
  protected readonly presets = computed(() => [
    ...this.equalizer.presets,
    ...this.equalizer.savedPresets(),
    { id: CUSTOM_ID, name: 'Custom' },
  ]);

  protected edit({ band, db }: EqChange): void {
    if (band === null) this.equalizer.setPreamp(db);
    else this.equalizer.setBand(band, db);
  }
}
