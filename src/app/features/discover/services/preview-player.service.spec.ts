import { TestBed } from '@angular/core/testing';
import { FakeAudio, song, track } from '../../../testing/fakes';
import { AUDIO_CONTEXT_FACTORY } from '../../equalizer/services/equalizer.service';
import { AUDIO_ELEMENT, AudioPlayerService } from '../../player/services/audio-player.service';
import { PREVIEW_AUDIO, PreviewPlayerService } from './preview-player.service';

describe('PreviewPlayerService', () => {
  let discAudio: FakeAudio;
  let previewAudio: FakeAudio;
  let player: AudioPlayerService;
  let preview: PreviewPlayerService;

  beforeEach(() => {
    localStorage.clear();
    discAudio = new FakeAudio();
    previewAudio = new FakeAudio();
    TestBed.configureTestingModule({
      providers: [
        { provide: AUDIO_ELEMENT, useValue: discAudio },
        { provide: PREVIEW_AUDIO, useValue: previewAudio },
        { provide: AUDIO_CONTEXT_FACTORY, useValue: () => null },
      ],
    });
    player = TestBed.inject(AudioPlayerService);
    preview = TestBed.inject(PreviewPlayerService);
    player.load(track('a'));
  });

  it('pauses the disc, then gives way when the disc starts again', async () => {
    await player.play();
    await preview.toggle(song(1));
    TestBed.tick();
    expect(discAudio.paused).toBe(true);
    expect(preview.songId()).toBe(1);

    await player.play();
    TestBed.tick();
    expect(preview.songId()).toBeNull();
    expect(previewAudio.paused).toBe(true);
  });

  it('stops on a second press and ignores songs without a preview', async () => {
    await preview.toggle(song(1));
    await preview.toggle(song(1));
    expect(preview.songId()).toBeNull();
    await preview.toggle({ ...song(2), previewUrl: null });
    expect(preview.state()).toBe('idle');
  });

  it('shows a failed preview', async () => {
    previewAudio.playError = new DOMException('x', 'NotSupportedError');
    await preview.toggle(song(1));
    expect(preview.state()).toBe('error');
  });
});
