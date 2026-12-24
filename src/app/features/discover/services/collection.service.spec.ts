import { TestBed } from '@angular/core/testing';
import { song, track } from '../../../testing/fakes';
import { CollectionService } from './collection.service';

describe('CollectionService', () => {
  beforeEach(() => localStorage.clear());
  const keys = (c: CollectionService) => c.items().map((i) => i.key);

  it('mixes store songs and library tracks, reorders, removes and persists', () => {
    const collection = TestBed.inject(CollectionService);
    expect(collection.add([song(1), song(2)])).toBe(2);
    expect(collection.add([song(2)])).toBe(0);
    collection.addTrack(track('a', 100));
    collection.addTrack(track('a', 100));
    collection.move('lib:a', 0);
    collection.move('apple:1', 99);
    expect(keys(collection)).toEqual(['lib:a', 'apple:2', 'apple:1']);
    collection.remove('apple:2');
    expect(collection.totalDuration()).toBe(300);
    collection.describe({ name: 'Road' });

    TestBed.resetTestingModule();
    const restored = TestBed.inject(CollectionService);
    expect(keys(restored)).toEqual(['lib:a', 'apple:1']);
    expect(restored.details().name).toBe('Road');
  });

  it('keeps the songs saved by the first version', () => {
    localStorage.setItem('audio-object:collection', JSON.stringify([song(5)]));
    expect(keys(TestBed.inject(CollectionService))).toEqual(['apple:5']);
  });
});
