import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SectionHeading } from '../../../shared/components/section-heading';
import { CUSTOM_ID, MAX_PRESET_NAME } from '../data/presets';
import { EqualizerService } from '../services/equalizer.service';
import { EqCard } from './eq-card';
import { EqChange } from './eq-plot';

/** Section 01: every preset as a figure, the editable custom curve, and the presets saved from it. */
@Component({
  selector: 'app-eq-gallery',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EqCard, NgTemplateOutlet, SectionHeading],
  templateUrl: './eq-gallery.html',
  styleUrl: './eq-gallery.scss',
})
export class EqGallery {
  protected readonly equalizer = inject(EqualizerService);
  protected readonly custom = CUSTOM_ID;
  protected readonly maxName = MAX_PRESET_NAME;

  protected edit({ band, db }: EqChange): void {
    // Editing the custom card starts from the custom curve, not the preset being heard.
    this.equalizer.select(CUSTOM_ID);
    if (band === null) this.equalizer.setPreamp(db);
    else this.equalizer.setBand(band, db);
  }

  protected save(event: Event, input: HTMLInputElement): void {
    event.preventDefault();
    this.equalizer.savePreset(input.value);
    input.value = '';
  }
}
