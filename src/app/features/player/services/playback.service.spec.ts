import { TestBed } from '@angular/core/testing';
import { FakeAudio, MemoryTrackStore, track } from '../../../testing/fakes';
import { AUDIO_CONTEXT_FACTORY } from '../../equalizer/services/equalizer.service';
import { MUSIC_PROVIDERS } from '../../library/models/music-provider';
import { MusicLibraryService } from '../../library/services/music-library.service';
import { TrackStore } from '../../library/services/track-store';
import { AUDIO_ELEMENT, AudioPlayerService } from './audio-player.service';
import { LID_LOAD_MS, PlaybackService } from './playback.service';

describe('PlaybackService', () => {
  let audio: FakeAudio;
  let player: AudioPlayerService;
  let playback: PlaybackService;

  beforeEach(async () => {
    localStorage.clear();
    audio = new FakeAudio();
    const tracks = [track('a'), track('b'), track('c')];
    TestBed.configureTestingModule({
      providers: [
        { provide: AUDIO_ELEMENT, useValue: audio },
        { provide: AUDIO_CONTEXT_FACTORY, useValue: () => null },
        { provide: TrackStore, useValue: new MemoryTrackStore() },
        { provide: MUSIC_PROVIDERS, multi: true, useValue: { id: 't', label: 't', load: async () => tracks } },
      ],
    });
    player = TestBed.inject(AudioPlayerService);
    playback = TestBed.inject(PlaybackService);
    await TestBed.inject(MusicLibraryService).addDemos();
    TestBed.tick();
  });

  const current = () => player.track()?.id;

  it('puts the first track on the disc with an empty queue', () => {
    expect(current()).toBe('a');
    expect(playback.queue()).toEqual([]);
  });

  it('plays queued tracks first, then carries on in library order', () => {
    playback.enqueue('c');
    playback.enqueue('a');
    playback.dequeue('a');
    expect(playback.queuePosition('c')).toBe(0);

    playback.next();
    expect(current()).toBe('c');
    expect(playback.queue()).toEqual([]);

    audio.emit('ended');
    expect(current()).toBe('b');
  });

  it('goes back from a queued track to the one it interrupted', () => {
    playback.enqueue('c');
    playback.next();
    playback.previous();
    expect(current()).toBe('a');
  });

  it('takes a queued track off the queue when it is played directly', () => {
    playback.enqueue('b');
    playback.playTrack('b');
    expect(playback.queue()).toEqual([]);
  });

  it('advances when a track ends', () => {
    audio.emit('ended');
    expect(current()).toBe('b');
    expect(audio.paused).toBe(false);
  });

  it('stops after the last track', () => {
    playback.playTrack('c');
    audio.emit('ended');

    expect(current()).toBe('c');
    expect(audio.paused).toBe(true);
  });

  it('repeats the current song, ahead of the queue, until Next is pressed', () => {
    playback.playTrack('b');
    playback.enqueue('a');
    playback.toggleRepeat();
    audio.currentTime = 200;
    audio.emit('ended');
    expect(current()).toBe('b');
    expect(audio.currentTime).toBe(0);
    expect(audio.paused).toBe(false);

    playback.next();
    expect(current()).toBe('a');
  });

  it('visits every track once while shuffling', () => {
    playback.toggleShuffle();
    const seen = [current()];
    playback.next();
    seen.push(current());
    playback.next();
    seen.push(current());

    expect([...seen].sort()).toEqual(['a', 'b', 'c']);
  });

  it('plays the rest of the shuffled round after a track picked by hand, then stops', () => {
    playback.toggleShuffle();
    playback.next();
    const second = current();
    const third = ['b', 'c'].find((id) => id !== second);

    playback.playTrack('a');
    audio.emit('ended');
    expect(current()).toBe(third);
    audio.emit('ended');
    expect(current()).toBe(third);
    expect(audio.paused).toBe(true);
  });

  it('mixes again each round, without playing a track twice in a row', () => {
    playback.toggleShuffle();
    const seen = [current()];
    for (let i = 1; i < 60; i++) {
      playback.next();
      seen.push(current());
    }
    const rounds = Array.from({ length: 20 }, (_, i) => seen.slice(i * 3, i * 3 + 3));
    expect(rounds.every((r) => new Set(r).size === 3)).toBe(true);
    expect(seen.some((id, i) => id === seen[i - 1])).toBe(false);
    expect(new Set(rounds.map((r) => r.join(''))).size).toBeGreaterThan(1);
  });

  it('remembers shuffle and repeat', () => {
    playback.toggleShuffle();
    playback.toggleRepeat();
    const reopened = TestBed.runInInjectionContext(() => new PlaybackService());
    expect(reopened.shuffle()).toBe(true);
    expect(reopened.repeat()).toBe(true);
  });

  it('seeks to a station', () => {
    playback.seekStation(12);
    expect(audio.currentTime).toBe(120);
  });

  it('stops when the lid opens and plays from the start after it closes', async () => {
    vi.useFakeTimers();
    playback.seekStation(12);
    playback.toggleLid();
    playback.toggle();
    expect(audio.paused).toBe(true);

    playback.toggleLid();
    expect(playback.discLoading()).toBe(true);
    await vi.advanceTimersByTimeAsync(LID_LOAD_MS);

    expect(audio.currentTime).toBe(0);
    expect(audio.paused).toBe(false);
    vi.useRealTimers();
  });
});
