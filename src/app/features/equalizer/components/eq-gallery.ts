import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AppearanceService } from '../../../core/services/appearance.service';
import { SectionHeading } from '../../../shared/components/section-heading';
import { CUSTOM_ID } from '../data/presets';
import { EqualizerService } from '../services/equalizer.service';
import { EqChange, EqPlot } from './eq-plot';

/** Section 01: every preset as a figure, plus the editable custom curve. */
@Component({
  selector: 'app-eq-gallery',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EqPlot, SectionHeading],
  template: `
    <app-section-heading number="01" title="Equalizer" />
    @if (!equalizer.supported()) {
      <p class="warning" role="alert">This browser has no Web Audio support, so sound modes are unavailable.</p>
    }
    <div class="grid">
      @for (preset of equalizer.presets; track preset.id) {
        <button
          type="button"
          class="card"
          [attr.aria-pressed]="equalizer.presetId() === preset.id"
          (click)="equalizer.select(preset.id)"
        >
          <span class="label name">{{ preset.name }}</span>
          <span>{{ preset.description }}</span>
          <app-eq-plot [settings]="preset" [curve]="appearance.grid()" />
        </button>
      }
      <div class="card">
        <button
          type="button"
          class="head"
          [attr.aria-pressed]="equalizer.presetId() === custom"
          (click)="equalizer.select(custom)"
        >
          <span class="label name">Custom</span>
          <span>Click a bead to set a band.</span>
        </button>
        <app-eq-plot
          [settings]="equalizer.customSettings()"
          [editable]="true"
          [curve]="appearance.grid()"
          (change)="edit($event)"
        />
      </div>
    </div>
  `,
  styleUrl: './eq-gallery.scss',
})
export class EqGallery {
  protected readonly equalizer = inject(EqualizerService);
  protected readonly appearance = inject(AppearanceService);
  protected readonly custom = CUSTOM_ID;

  protected edit({ band, db }: EqChange): void {
    // Editing the custom card starts from the custom curve, not the preset being heard.
    this.equalizer.select(CUSTOM_ID);
    if (band === null) this.equalizer.setPreamp(db);
    else this.equalizer.setBand(band, db);
  }
}
