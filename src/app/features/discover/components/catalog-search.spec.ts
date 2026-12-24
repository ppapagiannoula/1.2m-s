import { TestBed } from '@angular/core/testing';
import { FakeAudio, song } from '../../../testing/fakes';
import { AUDIO_CONTEXT_FACTORY } from '../../equalizer/services/equalizer.service';
import { AUDIO_ELEMENT } from '../../player/services/audio-player.service';
import { CatalogError, MUSIC_CATALOG } from '../models/catalog';
import { CollectionService } from '../services/collection.service';
import { PREVIEW_AUDIO } from '../services/preview-player.service';
import { CatalogSearch } from './catalog-search';

describe('CatalogSearch', () => {
  const songs = vi.fn();

  async function setup() {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        { provide: AUDIO_ELEMENT, useValue: new FakeAudio() },
        { provide: PREVIEW_AUDIO, useValue: new FakeAudio() },
        { provide: AUDIO_CONTEXT_FACTORY, useValue: () => null },
        { provide: MUSIC_CATALOG, useValue: { songs } },
      ],
    });
    const fixture = TestBed.createComponent(CatalogSearch);
    const search = async () => {
      fixture.componentInstance.term.set('abc');
      fixture.componentInstance.submit();
      await fixture.whenStable();
    };
    const click = async (text: string) => {
      const buttons = [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')];
      buttons.find((b) => b.textContent!.trim() === text)!.click();
      await fixture.whenStable();
    };
    await fixture.whenStable();
    return { fixture, search, click, text: () => (fixture.nativeElement as HTMLElement).textContent! };
  }

  it('searches, selects several songs and adds them to the collection', async () => {
    songs.mockResolvedValue([song(1), song(2)]);
    const { search, click, text } = await setup();
    await search();
    await click('Select all');
    await click('Add 2 to your disc');
    expect(TestBed.inject(CollectionService).items().length).toBe(2);
    expect(text()).toContain('Added');
  });

  it('shows empty and error states', async () => {
    songs.mockResolvedValueOnce([]).mockRejectedValueOnce(new CatalogError('offline'));
    const { search, text } = await setup();
    await search();
    expect(text()).toContain('Nothing found');
    await search();
    expect(text()).toContain('could not be reached');
  });
});
