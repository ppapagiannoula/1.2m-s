import { DestroyRef, InjectionToken, Injectable, computed, inject, signal } from '@angular/core';
import { PreferencesService } from '../../../core/services/preferences.service';
import { BANDS, BAND_Q, CUSTOM_ID, EqPreset, EqSettings, MAX_GAIN, MAX_PRESET_NAME, PRESETS } from '../data/presets';

export const AUDIO_CONTEXT_FACTORY = new InjectionToken<() => AudioContext | null>('AUDIO_CONTEXT_FACTORY', {
  providedIn: 'root',
  factory: () => () => (typeof AudioContext === 'undefined' ? null : new AudioContext()),
});

interface SavedEq extends EqSettings {
  readonly presetId: string;
}

const isSettings = (v: unknown): v is EqSettings => {
  const s = v as Partial<EqSettings> | null;
  return (
    typeof s?.preamp === 'number' &&
    Array.isArray(s.gains) &&
    s.gains.length === BANDS.length &&
    s.gains.every((g) => Number.isFinite(g))
  );
};

const isSaved = (v: unknown): v is SavedEq => isSettings(v) && typeof (v as SavedEq).presetId === 'string';

const isPresets = (v: unknown): v is EqPreset[] =>
  Array.isArray(v) &&
  v.every((p) => isSettings(p) && typeof (p as EqPreset).id === 'string' && typeof (p as EqPreset).name === 'string');

const clamp = (db: number): number => Math.max(-MAX_GAIN, Math.min(MAX_GAIN, db));
const linear = (db: number): number => 10 ** (db / 20);
const FLAT = PRESETS[0];

/**
 * Web Audio graph: media element -> preamp -> 10 peaking filters -> speakers.
 * The context is created on the first play, because browsers require a user gesture.
 */
@Injectable({ providedIn: 'root' })
export class EqualizerService {
  private readonly preferences = inject(PreferencesService);
  private readonly createContext = inject(AUDIO_CONTEXT_FACTORY);

  private context: AudioContext | null = null;
  private preampNode: GainNode | null = null;
  private filters: BiquadFilterNode[] = [];

  private readonly saved = this.preferences.read<SavedEq>(
    'equalizer',
    { presetId: PRESETS[0].id, preamp: 0, gains: PRESETS[0].gains },
    isSaved,
  );
  private readonly custom = signal<EqSettings>(this.saved.presetId === CUSTOM_ID ? this.saved : FLAT);

  private readonly own = signal<readonly EqPreset[]>(this.preferences.read('equalizer-presets', [], isPresets));

  readonly presets = PRESETS;
  /** Curves the visitor named and kept. Stored in this browser only. */
  readonly savedPresets = this.own.asReadonly();
  readonly presetId = signal(this.known(this.saved.presetId) ? this.saved.presetId : FLAT.id);
  readonly supported = signal(true);
  readonly customSettings = this.custom.asReadonly();
  readonly settings = computed<EqSettings>(() =>
    this.presetId() === CUSTOM_ID ? this.custom() : (this.find(this.presetId()) ?? FLAT),
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => void this.context?.close());
  }

  /** Routes the element through the filters. Call from a user gesture, before play(). */
  connect(element: HTMLMediaElement): void {
    if (!this.context) {
      if (!this.supported()) return;
      try {
        const context = this.createContext();
        if (!context) {
          this.supported.set(false);
          return;
        }
        const preamp = context.createGain();
        const filters = BANDS.map((frequency) => {
          const filter = context.createBiquadFilter();
          filter.type = 'peaking';
          filter.frequency.value = frequency;
          filter.Q.value = BAND_Q;
          return filter;
        });
        const output = filters.reduce<AudioNode>((previous, filter) => previous.connect(filter), preamp);
        output.connect(context.destination);
        // Last, so a failure above leaves the element playing directly.
        context.createMediaElementSource(element).connect(preamp);
        this.context = context;
        this.preampNode = preamp;
        this.filters = filters;
        this.apply();
      } catch {
        this.supported.set(false);
        return;
      }
    }
    if (this.context.state !== 'running') void this.context.resume().catch(() => undefined);
  }

  select(presetId: string): void {
    if (!this.known(presetId)) return;
    this.presetId.set(presetId);
    this.commit();
  }

  /** Editing a band starts a custom curve from whatever is currently heard. */
  setBand(index: number, db: number): void {
    if (index < 0 || index >= BANDS.length) return;
    const { preamp, gains } = this.settings();
    this.custom.set({ preamp, gains: gains.map((g, i) => (i === index ? clamp(db) : g)) });
    this.presetId.set(CUSTOM_ID);
    this.commit();
  }

  setPreamp(db: number): void {
    this.custom.set({ preamp: clamp(db), gains: [...this.settings().gains] });
    this.presetId.set(CUSTOM_ID);
    this.commit();
  }

  /** Keeps the custom curve under a name and switches to it. */
  savePreset(input: string): void {
    const name = input.trim().slice(0, MAX_PRESET_NAME);
    if (!name) return;
    const { preamp, gains } = this.custom();
    const preset: EqPreset = {
      id: `own-${crypto.randomUUID()}`,
      name,
      description: 'Your preset, saved from Custom.',
      preamp,
      gains: [...gains],
    };
    this.keep([...this.own(), preset]);
    this.select(preset.id);
  }

  deletePreset(id: string): void {
    const active = this.presetId() === id;
    this.keep(this.own().filter((p) => p.id !== id));
    if (active) this.select(FLAT.id);
  }

  private keep(presets: readonly EqPreset[]): void {
    this.own.set(presets);
    this.preferences.write('equalizer-presets', presets);
  }

  private find(id: string): EqPreset | undefined {
    return PRESETS.find((p) => p.id === id) ?? this.own().find((p) => p.id === id);
  }

  private known(id: string): boolean {
    return id === CUSTOM_ID || !!this.find(id);
  }

  private commit(): void {
    this.apply();
    const { preamp, gains } = this.settings();
    this.preferences.write('equalizer', { presetId: this.presetId(), preamp, gains });
  }

  private apply(): void {
    if (!this.context || !this.preampNode) return;
    const { preamp, gains } = this.settings();
    const now = this.context.currentTime;
    // Short ramps avoid clicks while music is playing.
    this.preampNode.gain.setTargetAtTime(linear(preamp), now, 0.02);
    this.filters.forEach((filter, i) => filter.gain.setTargetAtTime(gains[i], now, 0.02));
  }
}
