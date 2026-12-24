import { TestBed } from '@angular/core/testing';
import { FakeAudio, track } from '../../../testing/fakes';
import { AUDIO_CONTEXT_FACTORY } from '../../equalizer/services/equalizer.service';
import { AUDIO_ELEMENT, AudioPlayerService } from './audio-player.service';

describe('AudioPlayerService', () => {
  let audio: FakeAudio;
  let player: AudioPlayerService;

  beforeEach(() => {
    localStorage.clear();
    audio = new FakeAudio();
    TestBed.configureTestingModule({
      providers: [
        { provide: AUDIO_ELEMENT, useValue: audio },
        { provide: AUDIO_CONTEXT_FACTORY, useValue: () => null },
      ],
    });
    player = TestBed.inject(AudioPlayerService);
  });

  it('loads a track and tracks time and progress', () => {
    player.load(track('a', 200));
    audio.currentTime = 50;
    audio.emit('timeupdate');

    expect(audio.src).toContain('a.mp3');
    expect(player.progress()).toBe(0.25);
    expect(player.remaining()).toBe(150);
  });

  it('plays and pauses', async () => {
    player.load(track('a'));
    await player.play();
    expect(player.status()).toBe('playing');

    player.pause();
    expect(player.status()).toBe('paused');
  });

  it('explains a blocked autoplay without treating it as a failure', async () => {
    audio.playError = new DOMException('', 'NotAllowedError');
    player.load(track('a'));
    await player.play();

    expect(player.status()).toBe('paused');
    expect(player.error()).toContain('autoplay');
  });

  it('reports a missing file', () => {
    player.load(track('a'));
    audio.emit('error');

    expect(player.status()).toBe('error');
    expect(player.error()).toBeTruthy();
  });

  it('clamps seek and volume', () => {
    player.load(track('a', 100));
    player.seek(500);
    player.setVolume(3);

    expect(audio.currentTime).toBe(100);
    expect(audio.volume).toBe(1);
  });

  it('mutes, and unmutes when the volume is raised', () => {
    player.toggleMute();
    expect(audio.muted).toBe(true);
    player.setVolume(0.5);
    expect(audio.muted).toBe(false);
  });
});
