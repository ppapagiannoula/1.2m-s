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
    await TestBed.inject(MusicLibraryService).init();
    TestBed.tick();
  });

  const current = () => player.track()?.id;

  it('puts the first track on the disc and queues everything', () => {
    expect(current()).toBe('a');
    expect(playback.queue()).toEqual(['a', 'b', 'c']);
  });

  it('skips tracks removed from the queue', () => {
    playback.dequeue('b');
    playback.next();
    expect(current()).toBe('c');

    playback.enqueue('b');
    playback.previous();
    expect(current()).toBe('b');
  });

  it('advances when a track ends', () => {
    audio.emit('ended');
    expect(current()).toBe('b');
    expect(audio.paused).toBe(false);
  });

  it('stops at the end when repeat is off', () => {
    playback.playTrack('c');
    playback.toggleRepeat();
    audio.emit('ended');

    expect(current()).toBe('c');
    expect(audio.paused).toBe(true);
  });

  it('visits every queued track once while shuffling', () => {
    playback.toggleShuffle();
    const seen = [current()];
    playback.next();
    seen.push(current());
    playback.next();
    seen.push(current());

    expect([...seen].sort()).toEqual(['a', 'b', 'c']);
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

  it('loops a section and drops the loop when the track changes', () => {
    playback.playSection(40, 80, true);
    TestBed.tick();
    audio.currentTime = 80.1;
    audio.emit('timeupdate');
    TestBed.tick();
    expect(audio.currentTime).toBe(40);

    playback.playTrack('b');
    TestBed.tick();
    expect(playback.loop()).toBeNull();
  });
});
