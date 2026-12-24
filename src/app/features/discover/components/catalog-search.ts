import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { NotificationService } from '../../../core/services/notification.service';
import { shortClock } from '../../../core/utils/format';
import { Pill } from '../../../shared/components/pill';
import { CatalogAlbum, CatalogArtist, CatalogError, CatalogSong, MUSIC_CATALOG } from '../models/catalog';
import { CollectionService } from '../services/collection.service';
import { PreviewPlayerService } from '../services/preview-player.service';
import { PreviewButton } from './preview-button';

export const SEARCH_DELAY_MS = 600;

export type SearchKind = 'songs' | 'albums' | 'artists';

type Results =
  | { readonly kind: 'songs'; readonly items: readonly CatalogSong[] }
  | { readonly kind: 'albums'; readonly items: readonly CatalogAlbum[] }
  | { readonly kind: 'artists'; readonly items: readonly CatalogArtist[] };

interface Opened {
  readonly kind: 'albums' | 'artists';
  readonly id: number;
  readonly name: string;
}

const MESSAGES = {
  offline: 'Apple Music could not be reached. Check your connection.',
  busy: 'Too many searches in a row. Wait a minute, then try again.',
  server: 'Apple Music did not answer properly. Try again.',
} as const;

/** Search box, results and multi-select. */
@Component({
  selector: 'app-catalog-search',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Pill, PreviewButton],
  templateUrl: './catalog-search.html',
  styleUrl: './catalog-search.scss',
})
export class CatalogSearch {
  private readonly catalog = inject(MUSIC_CATALOG);
  private readonly notifications = inject(NotificationService);
  private readonly preview = inject(PreviewPlayerService);
  protected readonly collection = inject(CollectionService);
  protected readonly shortClock = shortClock;

  protected readonly kinds: readonly { id: SearchKind; label: string }[] = [
    { id: 'songs', label: 'Songs' },
    { id: 'albums', label: 'Albums' },
    { id: 'artists', label: 'Artists' },
  ];

  readonly term = signal('');
  readonly kind = signal<SearchKind>('songs');
  readonly opened = signal<Opened | null>(null);
  readonly status = signal<'idle' | 'loading' | 'done' | 'error'>('idle');
  readonly error = signal('');
  private readonly results = signal<Results>({ kind: 'songs', items: [] });
  private readonly selectedIds = signal<ReadonlySet<number>>(new Set());

  readonly songs = computed(() => {
    const r = this.results();
    return r.kind === 'songs' ? r.items : [];
  });
  readonly albums = computed(() => {
    const r = this.results();
    return r.kind === 'albums' ? r.items : [];
  });
  readonly artists = computed(() => {
    const r = this.results();
    return r.kind === 'artists' ? r.items : [];
  });
  protected readonly empty = computed(() => !this.results().items.length);
  /** Songs on screen that can still be added. */
  private readonly addable = computed(() => this.songs().filter((s) => !this.collection.hasSong(s.id)));
  readonly selected = computed(() => this.addable().filter((s) => this.selectedIds().has(s.id)));
  protected readonly allSelected = computed(
    () => this.addable().length > 0 && this.selected().length === this.addable().length,
  );
  protected readonly canSelect = computed(() => this.addable().length > 0);
  protected readonly announcement = computed(() => {
    if (this.status() === 'loading') return 'Searching…';
    if (this.status() !== 'done') return '';
    const n = this.results().items.length;
    return n ? `${n} ${n === 1 ? 'result' : 'results'}` : 'No results';
  });

  private timer: ReturnType<typeof setTimeout> | undefined;
  private request: AbortController | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.cancel());
  }

  /** Searches shortly after typing stops, to stay inside Apple's rate limit. */
  onInput(value: string): void {
    this.term.set(value);
    this.opened.set(null);
    this.cancel();
    if (value.trim().length < 2) this.reset();
    else this.timer = setTimeout(() => void this.run(), SEARCH_DELAY_MS);
  }

  submit(event?: Event): void {
    event?.preventDefault();
    this.opened.set(null);
    this.cancel();
    if (this.term().trim()) void this.run();
  }

  setKind(kind: SearchKind): void {
    this.kind.set(kind);
    this.reset();
    this.submit();
  }

  open(kind: Opened['kind'], id: number, name: string): void {
    this.opened.set({ kind, id, name });
    this.cancel();
    void this.run();
  }

  back(): void {
    this.submit();
  }

  retry(): void {
    this.cancel();
    void this.run();
  }

  isSelected(id: number): boolean {
    return this.selectedIds().has(id);
  }

  toggleSelect(id: number): void {
    this.selectedIds.update((ids) => {
      const next = new Set(ids);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  toggleAll(): void {
    this.selectedIds.set(new Set(this.allSelected() ? [] : this.addable().map((s) => s.id)));
  }

  add(songs: readonly CatalogSong[]): void {
    const n = this.collection.add(songs);
    if (n) this.notifications.info(n === 1 ? `Added “${songs[0].title}”.` : `Added ${n} songs.`);
    this.selectedIds.update((ids) => new Set([...ids].filter((id) => !this.collection.hasSong(id))));
  }

  private cancel(): void {
    clearTimeout(this.timer);
    this.request?.abort();
    this.request = undefined;
  }

  private reset(): void {
    this.preview.stop();
    this.status.set('idle');
    this.results.set({ kind: 'songs', items: [] });
    this.selectedIds.set(new Set());
  }

  private async run(): Promise<void> {
    const request = (this.request = new AbortController());
    this.reset();
    this.status.set('loading');
    try {
      const results = await this.fetch(request.signal);
      if (request.signal.aborted) return;
      this.results.set(results);
      this.status.set('done');
    } catch (error) {
      if (request.signal.aborted) return;
      this.error.set(MESSAGES[error instanceof CatalogError ? error.kind : 'server']);
      this.status.set('error');
    }
  }

  private async fetch(signal: AbortSignal): Promise<Results> {
    const opened = this.opened();
    if (opened) {
      const items =
        opened.kind === 'albums'
          ? await this.catalog.albumSongs(opened.id, signal)
          : await this.catalog.artistSongs(opened.id, signal);
      return { kind: 'songs', items };
    }
    const term = this.term().trim();
    switch (this.kind()) {
      case 'songs':
        return { kind: 'songs', items: await this.catalog.songs(term, signal) };
      case 'albums':
        return { kind: 'albums', items: await this.catalog.albums(term, signal) };
      case 'artists':
        return { kind: 'artists', items: await this.catalog.artists(term, signal) };
    }
  }
}
