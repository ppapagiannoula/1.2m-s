import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NotificationService } from '../../core/services/notification.service';
import { MixItem, itemArtist, itemTitle } from '../discover/models/mix';
import { CollectionService } from '../discover/services/collection.service';
import { MusicLibraryService } from '../library/services/music-library.service';
import { MAX_NAME, MAX_NOTE, MAX_SHARED, SharedEntry, encodeDisc } from './share-code';

/** Name the disc, add a note, pick a cover and get a link. */
@Component({
  selector: 'app-share-disc',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h3 class="label">Share this disc</h3>
    <label for="disc-name">Name</label>
    <input
      #name
      id="disc-name"
      [maxLength]="maxName"
      [value]="collection.details().name"
      (input)="set('name', name.value)"
    />
    <label for="disc-note">Note</label>
    <textarea
      #note
      id="disc-note"
      rows="2"
      [maxLength]="maxNote"
      [value]="collection.details().note"
      (input)="set('note', note.value)"
    ></textarea>
    <label for="disc-cover">Cover</label>
    <select #cover id="disc-cover" (change)="set('cover', cover.value)">
      @for (item of collection.items(); track item.key) {
        <option [value]="item.key" [selected]="item.key === collection.details().cover">{{ title(item) }}</option>
      }
    </select>

    @if (localFiles()) {
      <p class="hint">
        Imported files without an Apple Music match are listed by name only. Their audio stays in your browser.
      </p>
    }
    @if (collection.items().length > maxShared) {
      <p class="hint">A link holds the first {{ maxShared }} tracks.</p>
    }
    <div class="actions">
      <button type="button" class="link strong" (click)="share()">Share</button>
    </div>
    @if (link()) {
      <input class="url" readonly aria-label="Share link" [value]="link()" (focus)="select($event)" />
      <a class="link" target="_blank" rel="noopener" [href]="link()">Preview the shared disc ↗</a>
      @if (local) {
        <p class="hint">This link opens only on this computer until the app is published online.</p>
      }
    }
  `,
  styles: `
    @use 'mixins' as m;

    :host {
      display: grid;
      gap: var(--unit);
      margin-top: var(--section-gap);
    }

    input,
    textarea,
    select {
      width: 100%;
      margin-top: calc(-1 * var(--unit));
      padding: 6px 0;
      border: 0;
      border-bottom: 1px solid var(--ink);
      border-radius: 0;
      background: var(--paper);
      color: inherit;
      font: inherit;
      resize: vertical;

      &:focus-visible {
        outline: 1px dashed var(--ink);
        outline-offset: 3px;
      }
    }

    .url {
      margin-top: 0;
    }

    .actions {
      display: flex;
      gap: var(--gutter);
    }

    .hint {
      opacity: 0.65;
    }
  `,
})
export class ShareDisc {
  protected readonly collection = inject(CollectionService);
  private readonly library = inject(MusicLibraryService);
  private readonly notifications = inject(NotificationService);
  protected readonly title = itemTitle;
  protected readonly maxName = MAX_NAME;
  protected readonly maxNote = MAX_NOTE;
  protected readonly maxShared = MAX_SHARED;
  protected readonly local = ['localhost', '127.0.0.1'].includes(location.hostname);

  private readonly made = signal<{ url: string; items: readonly MixItem[] } | null>(null);
  /** Hidden as soon as the disc changes, so an outdated link is never offered. */
  protected readonly link = computed(() => {
    const made = this.made();
    return made?.items === this.collection.items() ? made.url : '';
  });
  protected readonly localFiles = computed(() => this.entries().some((e) => e.kind === 'file'));

  private readonly entries = computed(() => this.collection.items().map((item) => this.entry(item)));

  protected set(field: 'name' | 'note' | 'cover', value: string): void {
    this.collection.describe({ [field]: value });
    this.made.set(null);
  }

  /** The system share sheet where there is one, otherwise the clipboard. The link is shown either way. */
  protected async share(): Promise<void> {
    const url = this.build();
    if (typeof navigator.share === 'function') {
      // Rejects when the visitor closes the sheet, which is not an error.
      await navigator.share({ title: this.collection.details().name || 'A disc for you', url }).catch(() => undefined);
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      this.notifications.info('Link copied.');
    } catch {
      this.notifications.error('Could not copy. Select the link below and copy it yourself.');
    }
  }

  protected select(event: Event): void {
    (event.target as HTMLInputElement).select();
  }

  private build(): string {
    const { name, note, cover } = this.collection.details();
    const items = this.collection.items();
    const code = encodeDisc({
      name,
      note,
      cover: Math.max(
        0,
        items.findIndex((i) => i.key === cover),
      ),
      entries: this.entries(),
    });
    const url = new URL(`disc#${code}`, document.baseURI).href;
    this.made.set({ url, items });
    return url;
  }

  private entry(item: MixItem): SharedEntry {
    const base = { title: itemTitle(item), artist: itemArtist(item) };
    if (item.kind === 'apple') return { ...base, kind: 'apple', id: item.song.id };
    const track = this.library.find(item.trackId);
    // A confirmed match gives the recipient the store's preview and link, not just a file name.
    if (track?.origin === 'file' && item.match) {
      const { id, title, artist } = item.match;
      return { kind: 'apple', id, title, artist };
    }
    if (track?.origin === 'sample') return { ...base, kind: 'demo', id: track.id };
    if (track?.origin === 'url') return { ...base, kind: 'url', url: track.url };
    return { ...base, kind: 'file' };
  }
}
