import { SharedDisc, decodeDisc, encodeDisc } from './share-code';

describe('share code', () => {
  const disc: SharedDisc = {
    name: 'Δίσκος ♫',
    note: 'for the road',
    cover: 1,
    entries: [
      { kind: 'file', title: 'Mine', artist: 'Local file' },
      { kind: 'apple', id: 7, title: 'Song', artist: 'Artist' },
      { kind: 'demo', id: 'x', title: 'Demo', artist: 'Band' },
    ],
  };

  it('survives the trip through a link', () => {
    const code = encodeDisc(disc);
    expect(code).toMatch(/^[\w-]+$/);
    expect(decodeDisc(code)).toEqual(disc);
  });

  it('rejects what is not a disc and never yields a script link', () => {
    for (const bad of ['', '!!!', btoa('{"v":2}'), btoa('null'), 'a'.repeat(30_000)])
      expect(decodeDisc(bad)).toBeNull();
    const hostile = btoa(JSON.stringify({ v: 1, i: [['url', 'javascript:alert(1)', 't', 'a']] }));
    expect(decodeDisc(hostile)!.entries[0].kind).toBe('file');
  });
});
