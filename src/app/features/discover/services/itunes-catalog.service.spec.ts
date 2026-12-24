import { CALLS_PER_MINUTE, ItunesCatalogService } from './itunes-catalog.service';

const row = {
  kind: 'song',
  trackId: 1,
  trackName: 'Song',
  artistName: 'Artist',
  trackTimeMillis: 61_400,
  artworkUrl100: 'https://example.org/100x100bb.jpg',
  previewUrl: 'http://insecure.example.org/a.m4a',
};

describe('ItunesCatalogService', () => {
  const fetchMock = vi.fn();
  let catalog: ItunesCatalogService;
  const reply = (status: number, results: unknown[] = []) =>
    fetchMock.mockImplementation(async () => new Response(JSON.stringify({ results }), { status }));

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    catalog = new ItunesCatalogService();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('maps songs, skips other rows and rejects insecure URLs', async () => {
    reply(200, [{ wrapperType: 'collection' }, row]);
    expect(await catalog.songs('a & b')).toEqual([
      {
        id: 1,
        title: 'Song',
        artist: 'Artist',
        album: '',
        duration: 61,
        artworkUrl: 'https://example.org/200x200bb.jpg',
        previewUrl: null,
        storeUrl: '',
      },
    ]);
    expect(fetchMock.mock.calls[0][0]).toContain('term=a+%26+b');
  });

  it('answers a repeated search from memory', async () => {
    reply(200, [row]);
    await catalog.songs('x');
    await catalog.songs('x');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('reports throttling, server errors and a lost connection', async () => {
    reply(403);
    await expect(catalog.songs('a')).rejects.toMatchObject({ kind: 'busy' });
    reply(500);
    await expect(catalog.songs('b')).rejects.toMatchObject({ kind: 'server' });
    fetchMock.mockRejectedValue(new TypeError('failed'));
    await expect(catalog.songs('c')).rejects.toMatchObject({ kind: 'offline' });
  });

  it('stops before passing the rate limit', async () => {
    reply(200);
    for (let i = 0; i < CALLS_PER_MINUTE; i++) await catalog.songs(`t${i}`);
    await expect(catalog.songs('one more')).rejects.toMatchObject({ kind: 'busy' });
    expect(fetchMock).toHaveBeenCalledTimes(CALLS_PER_MINUTE);
  });
});
