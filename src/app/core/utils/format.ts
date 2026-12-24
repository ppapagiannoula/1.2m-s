export const STATION_COUNT = 24;

const pad = (n: number): string => String(n).padStart(2, '0');

const whole = (seconds: number): number => (Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0);

/** 145 -> "02:25" */
export function clock(seconds: number): string {
  const s = whole(seconds);
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
}

/** 509 -> "8:29" */
export function shortClock(seconds: number): string {
  const s = whole(seconds);
  return `${Math.floor(s / 60)}:${pad(s % 60)}`;
}

/** 204 -> "3 min 24 s" */
export function spokenTime(seconds: number): string {
  const s = whole(seconds);
  return `${Math.floor(s / 60)} min ${s % 60} s`;
}

export function perStation(duration: number): string {
  return `${(Math.max(duration, 0) / STATION_COUNT).toFixed(1)} s`;
}

/** 4 -> "iv" */
export function roman(n: number): string {
  const table: readonly (readonly [number, string])[] = [
    [100, 'c'],
    [90, 'xc'],
    [50, 'l'],
    [40, 'xl'],
    [10, 'x'],
    [9, 'ix'],
    [5, 'v'],
    [4, 'iv'],
    [1, 'i'],
  ];
  let rest = n;
  let out = '';
  for (const [value, glyph] of table) {
    while (rest >= value) {
      out += glyph;
      rest -= value;
    }
  }
  return out;
}

const WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

export function trackWord(n: number): string {
  return WORDS[n - 1] ?? String(n);
}
