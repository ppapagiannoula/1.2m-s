import { TestBed } from '@angular/core/testing';
import { MemoryTrackStore, track } from '../../../testing/fakes';
import { MUSIC_PROVIDERS } from '../models/music-provider';
import { MusicLibraryService } from './music-library.service';
import { PlaylistService } from './playlist.service';
import { TrackStore } from './track-store';

describe('PlaylistService', () => {
  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        { provide: TrackStore, useValue: new MemoryTrackStore() },
        { provide: MUSIC_PROVIDERS, multi: true, useValue: { id: 't', label: 't', load: async () => [track('a')] } },
      ],
    });
    await TestBed.inject(MusicLibraryService).init();
  });

  it('saves, renames, exports and deletes', () => {
    const playlists = TestBed.inject(PlaylistService);
    const { id } = playlists.save('  Night  ', ['a', 'gone']);
    playlists.rename(id, 'Late night');

    expect(playlists.export(id)).toEqual({
      version: 1,
      name: 'Late night',
      tracks: [{ title: 'Track a', artist: 'Artist', duration: 240, url: 'https://example.org/a.mp3' }],
    });
    expect(localStorage.getItem('audio-object:playlists')).toContain('Late night');

    playlists.delete(id);
    expect(playlists.playlists()).toEqual([]);
  });
});
