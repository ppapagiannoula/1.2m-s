import { TestBed } from '@angular/core/testing';
import { BANDS, CUSTOM_ID, PRESETS } from '../data/presets';
import { AUDIO_CONTEXT_FACTORY, EqualizerService } from './equalizer.service';

const param = () => ({
  value: 0,
  setTargetAtTime(v: number) {
    this.value = v;
  },
});

function fakeContext() {
  const filters: { gain: ReturnType<typeof param>; frequency: { value: number } }[] = [];
  const node = () => ({ connect: <T>(next: T) => next });
  const preamp = { ...node(), gain: param() };
  const context = {
    state: 'suspended',
    currentTime: 0,
    destination: {},
    resume: vi.fn(async () => undefined),
    close: vi.fn(async () => undefined),
    createGain: () => preamp,
    createBiquadFilter: () => {
      const filter = { ...node(), type: '', Q: { value: 0 }, frequency: { value: 0 }, gain: param() };
      filters.push(filter);
      return filter;
    },
    createMediaElementSource: vi.fn(() => node()),
  };
  return { context, filters, preamp };
}

describe('EqualizerService', () => {
  let fake: ReturnType<typeof fakeContext>;

  const create = (factory: () => unknown) => {
    TestBed.configureTestingModule({ providers: [{ provide: AUDIO_CONTEXT_FACTORY, useValue: factory }] });
    return TestBed.inject(EqualizerService);
  };

  beforeEach(() => {
    localStorage.clear();
    fake = fakeContext();
  });

  it('gives every preset one gain per band', () => {
    for (const preset of PRESETS) expect(preset.gains).toHaveLength(BANDS.length);
  });

  it('builds the graph once and applies the chosen preset to the filters', () => {
    const eq = create(() => fake.context);
    eq.connect({} as HTMLMediaElement);
    eq.connect({} as HTMLMediaElement);
    eq.select('rock');

    expect(fake.context.createMediaElementSource).toHaveBeenCalledTimes(1);
    expect(fake.context.resume).toHaveBeenCalled();
    expect(fake.filters.map((f) => f.frequency.value)).toEqual([...BANDS]);
    expect(fake.filters.map((f) => f.gain.value)).toEqual([5, 3, -2, -3, 1, 4, 5, 4, 3, 2]);
    expect(fake.preamp.gain.value).toBeCloseTo(10 ** (-5 / 20));
  });

  it('turns an edit into a clamped custom curve based on the current preset', () => {
    const eq = create(() => fake.context);
    eq.select('rock');
    eq.setBand(0, 40);

    expect(eq.presetId()).toBe(CUSTOM_ID);
    expect(eq.settings().gains.slice(0, 2)).toEqual([12, 3]);
  });

  it('restores the saved choice', () => {
    create(() => null).select('jazz');
    TestBed.resetTestingModule();
    expect(create(() => null).presetId()).toBe('jazz');
  });

  it('keeps a named preset across a reload and falls back to Flat when it is deleted', () => {
    const eq = create(() => null);
    eq.setBand(0, 6);
    eq.savePreset('  Evening ');
    const { id, name, gains } = eq.savedPresets()[0];
    expect([name, gains[0], eq.presetId()]).toEqual(['Evening', 6, id]);

    TestBed.resetTestingModule();
    const again = create(() => null);
    expect(again.settings().gains[0]).toBe(6);
    again.deletePreset(id);
    expect(again.presetId()).toBe('flat');
    expect(again.savedPresets()).toEqual([]);
  });

  it('ignores a saved choice that no longer exists', () => {
    localStorage.setItem(
      'audio-object:equalizer',
      JSON.stringify({ presetId: 'gone', preamp: 0, gains: PRESETS[1].gains }),
    );
    expect(create(() => null).presetId()).toBe('flat');
  });

  it('degrades when Web Audio is missing', () => {
    const eq = create(() => null);
    eq.connect({} as HTMLMediaElement);
    expect(eq.supported()).toBe(false);
  });
});
