import { TestBed } from '@angular/core/testing';
import { NotificationService } from '../../../core/services/notification.service';
import { MemoryTrackStore, track } from '../../../testing/fakes';
import { MUSIC_PROVIDERS } from '../models/music-provider';
import { DURATION_PROBE } from './audio-metadata';
import { MusicLibraryService, isMp3 } from './music-library.service';
import { TrackStore } from './track-store';

const file = (name: string, type = 'audio/mpeg') => new File(['x'], name, { type });

describe('MusicLibraryService', () => {
  let library: MusicLibraryService;
  let store: MemoryTrackStore;
  let revoked: string[];

  beforeEach(async () => {
    revoked = [];
    let n = 0;
    URL.createObjectURL = () => `blob:${n++}`;
    URL.revokeObjectURL = (url) => void revoked.push(url);
    store = new MemoryTrackStore();
    TestBed.configureTestingModule({
      providers: [
        { provide: TrackStore, useValue: store },
        {
          provide: DURATION_PROBE,
          useValue: (url: string) => (url.includes('bad') || url === 'blob:1' ? Promise.reject() : Promise.resolve(90)),
        },
        { provide: MUSIC_PROVIDERS, multi: true, useValue: { id: 't', label: 't', load: async () => [track('demo')] } },
      ],
    });
    localStorage.clear();
    library = TestBed.inject(MusicLibraryService);
    await library.init();
  });

  it('starts with the demo tracks', () => {
    expect(library.hasDemos()).toBe(true);
  });

  it('adds and removes the demo tracks on request, keeping imports', async () => {
    await library.importFiles([file('mine.mp3')]);
    library.removeDemos();
    expect(library.tracks().map((t) => t.title)).toEqual(['mine']);
    expect(library.hasDemos()).toBe(false);

    await library.addDemos();
    await library.addDemos();
    expect(library.tracks().map((t) => t.id)[0]).toBe('demo');
    expect(library.tracks().length).toBe(2);
  });

  it('accepts MP3 by type, or by extension when the type is unknown', () => {
    expect(isMp3(file('a.mp3'))).toBe(true);
    expect(isMp3(file('a.MP3', ''))).toBe(true);
    expect(isMp3(file('a.mp3', 'text/plain'))).toBe(false);
    expect(isMp3(file('a.wav', 'audio/wav'))).toBe(false);
  });

  it('imports good files, rejects the rest and frees unused object URLs', async () => {
    const result = await library.importFiles([
      file('My_Song.mp3'),
      file('corrupt.mp3'),
      file('notes.txt', 'text/plain'),
    ]);

    expect(result.added.map((t) => t.title)).toEqual(['My Song']);
    expect(result.rejected).toEqual(['corrupt.mp3', 'notes.txt']);
    expect(revoked).toEqual(['blob:1']);
    expect(store.rows.size).toBe(1);
    expect(library.isImporting()).toBe(false);
    expect(TestBed.inject(NotificationService).notice()?.kind).toBe('error');
  });

  it('removes an imported track, its saved copy and its object URL', async () => {
    const {
      added: [imported],
    } = await library.importFiles([file('a.mp3')]);
    await library.remove(imported.id);

    expect(library.tracks().map((t) => t.id)).toEqual(['demo']);
    expect(revoked).toContain(imported.url);
    expect(store.rows.size).toBe(0);
  });

  it('never removes sample tracks', async () => {
    await library.remove('demo');
    expect(library.tracks()).toHaveLength(1);
  });

  it('adds http addresses once and refuses anything else', async () => {
    const url = 'https://example.org/My%20Tune.mp3';
    expect((await library.addFromUrl(url))?.title).toBe('My Tune');
    await library.addFromUrl(url);

    expect(await library.addFromUrl('javascript:alert(1)')).toBeNull();
    expect(await library.addFromUrl('https://example.org/bad.mp3')).toBeNull();
    expect(library.tracks()).toHaveLength(2);
  });
});
