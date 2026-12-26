import { TestBed } from '@angular/core/testing';
import { song } from '../../../testing/fakes';
import { MUSIC_CATALOG } from '../models/catalog';
import { CollectionService } from '../services/collection.service';
import { PREVIEW_AUDIO } from '../services/preview-player.service';
import { FakeAudio, track } from '../../../testing/fakes';
import { AUDIO_ELEMENT } from '../../player/services/audio-player.service';
import { AUDIO_CONTEXT_FACTORY } from '../../equalizer/services/equalizer.service';
import { MatchSong, searchTerm } from './match-song';

describe('MatchSong', () => {
  it('turns a file name into a search term', () => {
    expect(searchTerm('03 Riding Alone - Love Song (Official Video) [320]')).toBe('Riding Alone Love Song');
    expect(searchTerm('1. Eli')).toBe('Eli');
    expect(searchTerm('99 Luftballons')).toBe('99 Luftballons');
  });

  it('matches nothing until a result is picked', async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        { provide: MUSIC_CATALOG, useValue: { songs: async () => [song(1), song(2)] } },
        { provide: AUDIO_ELEMENT, useValue: new FakeAudio() },
        { provide: PREVIEW_AUDIO, useValue: new FakeAudio() },
        { provide: AUDIO_CONTEXT_FACTORY, useValue: () => null },
      ],
    });
    const collection = TestBed.inject(CollectionService);
    collection.addTrack(track('a'));
    const fixture = TestBed.createComponent(MatchSong);
    const item = () =>
      collection.items()[0] as Extract<ReturnType<typeof collection.items>[number], { kind: 'library' }>;
    fixture.componentRef.setInput('item', item());
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;

    host.querySelector('button')!.click();
    await fixture.whenStable();
    expect(host.querySelectorAll('li').length).toBe(2);
    expect(item().match).toBeUndefined();

    [...host.querySelectorAll('button')].filter((b) => b.textContent!.trim() === 'Use this')[1].click();
    expect(item().match?.id).toBe(2);
  });
});
