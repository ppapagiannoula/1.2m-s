/** A shared disc travels entirely inside the link's fragment: no server, and no audio. */
export type SharedEntry = { readonly title: string; readonly artist: string } & (
  | { readonly kind: 'apple'; readonly id: number }
  | { readonly kind: 'demo'; readonly id: string }
  | { readonly kind: 'url'; readonly url: string }
  | { readonly kind: 'file' }
);

export interface SharedDisc {
  readonly name: string;
  readonly note: string;
  /** Index of the cover entry. */
  readonly cover: number;
  readonly entries: readonly SharedEntry[];
}

export const MAX_SHARED = 40;
export const MAX_NAME = 60;
export const MAX_NOTE = 280;
const MAX_CODE = 24_000;

type Row = [string, string | number, string, string];

export function encodeDisc(disc: SharedDisc): string {
  const rows: Row[] = disc.entries.slice(0, MAX_SHARED).map((e) => {
    const ref = e.kind === 'url' ? e.url : e.kind === 'file' ? '' : e.id;
    return [e.kind, ref, e.title, e.artist];
  });
  const json = JSON.stringify({ v: 1, n: disc.name, m: disc.note, c: disc.cover, i: rows });
  const binary = Array.from(new TextEncoder().encode(json), (b) => String.fromCharCode(b)).join('');
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const text = (v: unknown, max: number): string => (typeof v === 'string' ? v.slice(0, max) : '');

function toEntry(row: unknown): SharedEntry[] {
  if (!Array.isArray(row)) return [];
  const [kind, ref] = row;
  const base = { title: text(row[2], 200), artist: text(row[3], 200) };
  if (!base.title) return [];
  if (kind === 'apple' && Number.isSafeInteger(ref) && ref > 0) return [{ ...base, kind, id: ref }];
  if (kind === 'demo' && typeof ref === 'string') return [{ ...base, kind, id: ref }];
  // Anything but https (javascript:, data:, …) never becomes a link.
  if (kind === 'url' && typeof ref === 'string' && ref.startsWith('https://')) return [{ ...base, kind, url: ref }];
  return [{ ...base, kind: 'file' }];
}

/** A link is untrusted input: everything is checked, and null means it is not a disc. */
export function decodeDisc(code: string): SharedDisc | null {
  if (!code || code.length > MAX_CODE) return null;
  try {
    const binary = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
    const json = new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
    const data = JSON.parse(json) as { v?: unknown; n?: unknown; m?: unknown; c?: unknown; i?: unknown };
    if (data?.v !== 1 || !Array.isArray(data.i)) return null;
    const entries = data.i.slice(0, MAX_SHARED).flatMap(toEntry);
    if (!entries.length) return null;
    const cover = Number.isInteger(data.c) ? (data.c as number) : 0;
    return { name: text(data.n, MAX_NAME), note: text(data.m, MAX_NOTE), cover, entries };
  } catch {
    return null;
  }
}
