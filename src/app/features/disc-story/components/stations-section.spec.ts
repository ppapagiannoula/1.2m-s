import { TestBed } from '@angular/core/testing';
import { FakeAudio, MemoryTrackStore, track } from '../../../testing/fakes';
import { AUDIO_CONTEXT_FACTORY } from '../../equalizer/services/equalizer.service';
import { MUSIC_PROVIDERS } from '../../library/models/music-provider';
import { MusicLibraryService } from '../../library/services/music-library.service';
import { TrackStore } from '../../library/services/track-store';
import { AUDIO_ELEMENT, AudioPlayerService } from '../../player/services/audio-player.service';
import { PlaybackService } from '../../player/services/playback.service';
import { StationsSection } from './stations-section';

describe('StationsSection', () => {
  it('opens only the disc whose lid was clicked', async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        { provide: AUDIO_ELEMENT, useValue: new FakeAudio() },
        { provide: AUDIO_CONTEXT_FACTORY, useValue: () => null },
        { provide: TrackStore, useValue: new MemoryTrackStore() },
        { provide: MUSIC_PROVIDERS, multi: true, useValue: { id: 't', label: 't', load: async () => [track('a')] } },
      ],
    });
    const playback = TestBed.inject(PlaybackService);
    await TestBed.inject(MusicLibraryService).addDemos();
    const fixture = TestBed.createComponent(StationsSection);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const lids = () => host.querySelectorAll<SVGElement>('.lid-hit');
    const open = () => [...host.querySelectorAll('.lid')].map((l) => l.classList.contains('open'));

    lids()[1].dispatchEvent(new MouseEvent('click'));
    await fixture.whenStable();
    expect(playback.lidOpen()).toBe(true);
    expect(open()).toEqual([false, true, false, false, false, false]);

    lids()[1].dispatchEvent(new MouseEvent('click'));
    await fixture.whenStable();
    expect(playback.lidOpen()).toBe(false);
  });

  it('plays a part from its start and marks it', async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        { provide: AUDIO_ELEMENT, useValue: new FakeAudio() },
        { provide: AUDIO_CONTEXT_FACTORY, useValue: () => null },
        { provide: TrackStore, useValue: new MemoryTrackStore() },
        { provide: MUSIC_PROVIDERS, multi: true, useValue: { id: 't', label: 't', load: async () => [track('a')] } },
      ],
    });
    const playback = TestBed.inject(PlaybackService);
    await TestBed.inject(MusicLibraryService).addDemos();
    const fixture = TestBed.createComponent(StationsSection);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    TestBed.inject(AudioPlayerService);
    const items = () => [...host.querySelectorAll('li')];
    expect(items().some((li) => li.classList.contains('current'))).toBe(false);

    items()[1].querySelector<HTMLButtonElement>('button.link')!.click();
    await fixture.whenStable();
    expect(TestBed.inject(AudioPlayerService).currentTime()).toBe(40);
    expect(items().map((li) => li.classList.contains('current'))).toEqual([false, true, false, false, false, false]);
  });
});
