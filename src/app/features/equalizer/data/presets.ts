/** Centre frequencies of the ten peaking bands, in Hz. */
export const BANDS = [60, 170, 310, 600, 1000, 3000, 6000, 12000, 14000, 16000] as const;
export const BAND_Q = 1.4;
export const MAX_GAIN = 12;
export const GAIN_STEP = 3;

export interface EqSettings {
  /** dB applied before the bands, to leave headroom. */
  readonly preamp: number;
  /** dB per entry of BANDS. */
  readonly gains: readonly number[];
}

export interface EqPreset extends EqSettings {
  readonly id: string;
  readonly name: string;
  readonly description: string;
}

/** To add a sound preset, add one entry here. The UI and service pick it up. */
export const PRESETS: readonly EqPreset[] = [
  { id: 'flat', name: 'Flat', description: 'Every band at 0 dB.', preamp: 0, gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  {
    id: 'rock',
    name: 'Rock',
    description: 'Lows and highs up, mids down.',
    preamp: -5,
    gains: [5, 3, -2, -3, 1, 4, 5, 4, 3, 2],
  },
  { id: 'pop', name: 'Pop', description: 'Mids forward.', preamp: -5, gains: [-1, 2, 4, 5, 3, 0, -1, 1, 2, 2] },
  {
    id: 'tech',
    name: 'Tech',
    description: 'Hard lows, bright top.',
    preamp: -6,
    gains: [6, 4, 0, -2, -2, 2, 4, 5, 4, 3],
  },
  { id: 'bass', name: 'Bass', description: 'Low end first.', preamp: -8, gains: [8, 6, 3, 0, -2, -2, 0, 1, 1, 0] },
  {
    id: 'dance',
    name: 'Dance',
    description: 'Deep lows, quiet mids.',
    preamp: -8,
    gains: [8, 6, 2, -1, -1, -3, -4, -3, 1, 2],
  },
  {
    id: 'jazz',
    name: 'Jazz',
    description: 'Warm lows, open air.',
    preamp: -4,
    gains: [3, 2, 1, 2, -1, -1, 0, 2, 3, 4],
  },
  {
    id: 'vocal',
    name: 'Vocal',
    description: 'The voice in the middle.',
    preamp: -5,
    gains: [-3, -2, 0, 3, 5, 4, 1, -1, -2, -2],
  },
  {
    id: 'classical',
    name: 'Classical',
    description: 'Full lows, soft presence.',
    preamp: -4,
    gains: [4, 3, 2, 1, -1, -1, 0, 2, 3, 3],
  },
];

export const CUSTOM_ID = 'custom';
