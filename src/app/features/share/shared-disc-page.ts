import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NotificationService } from '../../core/services/notification.service';
import { counted, roman, shortClock } from '../../core/utils/format';
import { Pill } from '../../shared/components/pill';
import { ThemeToggle } from '../../shared/components/theme-toggle';
import { PreviewButton } from '../discover/components/preview-button';
import { CatalogSong, MUSIC_CATALOG } from '../discover/models/catalog';
import { CollectionService } from '../discover/services/collection.service';
import { PreviewPlayerService } from '../discover/services/preview-player.service';
import { MusicLibraryService } from '../library/services/music-library.service';
import { NotFoundPage } from '../not-found/not-found-page';
import { Disc } from '../player/components/disc';
import { AudioPlayerService } from '../player/services/audio-player.service';
import { PlaybackService } from '../player/services/playback.service';
import { copyLink } from './copy-link';
import { SharedEntry, decodeDisc } from './share-code';

/** What the person who receives a link sees. */
@Component({
  selector: 'app-shared-disc-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Disc, NotFoundPage, Pill, PreviewButton, RouterLink, ThemeToggle],
  templateUrl: './shared-disc-page.html',
  styleUrl: './shared-disc-page.scss',
})
export class SharedDiscPage {
  private readonly catalog = inject(MUSIC_CATALOG);
  private readonly collection = inject(CollectionService);
  private readonly library = inject(MusicLibraryService);
  private readonly notifications = inject(NotificationService);
  protected readonly preview = inject(PreviewPlayerService);
  protected readonly player = inject(AudioPlayerService);
  protected readonly playback = inject(PlaybackService);
  protected readonly roman = roman;

  private readonly fragment = toSignal(inject(ActivatedRoute).fragment);
  protected readonly disc = computed(() => decodeDisc(this.fragment() ?? ''));

  private readonly songs = signal<ReadonlyMap<number, CatalogSong>>(new Map());
  protected readonly loading = signal(false);
  protected readonly failed = signal(false);

  protected readonly rows = computed(() =>
    (this.disc()?.entries ?? []).map((entry) => ({
      entry,
      song: entry.kind === 'apple' ? this.songs().get(entry.id) : undefined,
    })),
  );
  protected readonly cover = computed(() => this.rows()[this.disc()?.cover ?? 0]?.song?.artworkUrl ?? '');

  protected readonly copied = signal('');
  /** The total is only given once every length is known. */
  protected readonly summary = computed(() => {
    const rows = this.rows();
    const count = counted(rows.length, 'track');
    const total = rows.reduce((sum, r) => sum + (r.song?.duration ?? NaN), 0);
    return total ? `${count} · ${shortClock(total)}` : count;
  });

  constructor() {
    void this.library.init();
    effect(() => {
      this.disc();
      untracked(() => void this.load());
    });
  }

  protected async load(): Promise<void> {
    const ids = (this.disc()?.entries ?? []).flatMap((e) => (e.kind === 'apple' ? [e.id] : []));
    this.failed.set(false);
    this.loading.set(ids.length > 0);
    try {
      const songs = await this.catalog.songsById(ids);
      this.songs.set(new Map(songs.map((s) => [s.id, s])));
    } catch {
      this.failed.set(true);
    }
    this.loading.set(false);
  }

  protected async copy(): Promise<void> {
    this.copied.set(await copyLink(location.href));
  }

  protected playing(entry: SharedEntry): boolean {
    return entry.kind === 'demo' && this.player.track()?.id === entry.id && this.player.isPlaying();
  }

  /** Playing a demo is asking for the demo audio, so it joins the library then and not before. */
  protected async toggleDemo(id: string): Promise<void> {
    if (this.player.track()?.id === id && this.player.isPlaying()) this.player.pause();
    else {
      await this.library.addDemos();
      this.preview.stop();
      this.playback.playTrack(id);
    }
  }

  protected async keep(): Promise<void> {
    if (this.rows().some((r) => r.entry.kind === 'demo')) await this.library.addDemos();
    const added = this.collection.add(this.rows().flatMap((r) => r.song ?? []));
    let demos = 0;
    for (const { entry } of this.rows()) {
      const track = entry.kind === 'demo' ? this.library.find(entry.id) : undefined;
      if (track && !this.collection.hasTrack(track.id)) {
        this.collection.addTrack(track);
        demos++;
      }
    }
    const n = added + demos;
    this.notifications.info(n ? `Added ${n} to your disc.` : 'These are already on your disc.');
  }
}
