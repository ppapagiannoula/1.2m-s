import { Injectable } from '@angular/core';
import { Track } from '../../../core/models/track';
import sampleTracks from '../data/sample-tracks.json';
import { MusicProvider } from '../models/music-provider';

@Injectable()
export class SampleMusicProvider implements MusicProvider {
  readonly id = 'sample';
  readonly label = 'Free demo audio';

  load(): Promise<readonly Track[]> {
    return Promise.resolve(sampleTracks.map((t): Track => ({ ...t, origin: 'sample' })));
  }
}
