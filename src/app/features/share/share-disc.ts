import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Pill } from '../../shared/components/pill';
import { MixItem, itemArtist, itemTitle } from '../discover/models/mix';
import { CollectionService } from '../discover/services/collection.service';
import { MusicLibraryService } from '../library/services/music-library.service';
import { copyLink } from './copy-link';
import { MAX_NAME, MAX_NOTE, MAX_SHARED, SharedEntry, encodeDisc } from './share-code';

/** Name the disc, add a note, pick a cover, then share or copy the link. */
@Component({
  selector: 'app-share-disc',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Pill],
  template: `
    <h3 class="label">Share this disc</h3>
    <div class="field">
      <label for="disc-name">Name</label>
      <input
        #name
        id="disc-name"
        autocomplete="off"
        [maxLength]="maxName"
        [value]="collection.details().name"
        (input)="set('name', name.value)"
      />
    </div>
    <div class="field">
      <label for="disc-note">Note</label>
      <textarea
        #note
        id="disc-note"
        rows="1"
        [maxLength]="maxNote"
        [value]="collection.details().note"
        (input)="set('note', note.value)"
      ></textarea>
    </div>
    <div class="field">
      <label for="disc-cover">Cover</label>
      <select #cover id="disc-cover" (change)="set('cover', cover.value)">
        @for (item of collection.items(); track item.key) {
          <option [value]="item.key" [selected]="item.key === collection.details().cover">{{ title(item) }}</option>
        }
      </select>
      <span class="change" aria-hidden="true">Change</span>
    </div>

    @if (localFiles()) {
      <p class="hint">
        Imported files without an Apple Music match are listed by name only. Their audio stays in your browser.
      </p>
    }
    @if (collection.items().length > maxShared) {
      <p class="hint">A link holds the first {{ maxShared }} tracks.</p>
    }
    <div class="actions">
      @if (canShare) {
        <app-pill label="Share" [filled]="true" (press)="share()" />
      }
      <app-pill label="Copy link" (press)="copy()" />
      <p class="strong" role="status">{{ status() }}</p>
    </div>
    <input
      class="url"
      readonly
      aria-label="Share link"
      [value]="shortLink()"
      (focus)="reveal($event)"
      (blur)="hide($event)"
    />
    <a class="link strong open" target="_blank" rel="noopener" [href]="link()"
      >Open the shared disc <span class="arrow right" aria-hidden="true">↓</span></a
    >
    @if (local) {
      <p class="hint">This link opens only on this computer until the app is published online.</p>
    }
  `,
  styles: `
    @use 'mixins' as m;

    :host {
      display: block;

      @include m.from(m.$desktop) {
        width: calc(60% - var(--gutter) * 0.4); // Three of its five columns.
      }
    }

    .field {
      position: relative;
      margin-top: var(--unit);
    }

    label,
    .change,
    .hint {
      opacity: 0.6;
    }

    label {
      display: block;
    }

    input,
    textarea,
    select {
      @include m.text-field;
      padding-block: 2px 3px;
      resize: none;
      field-sizing: content;
    }

    select {
      padding-right: 48px;
      cursor: pointer;
      text-overflow: ellipsis;
    }

    option {
      background: var(--paper);
    }

    .change {
      position: absolute;
      right: 0;
      bottom: 4px;
      pointer-events: none;
    }

    .hint {
      margin-top: var(--unit);
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--unit);
      margin-top: 17px;

      .strong {
        margin-left: 4px;
      }
    }

    .url {
      margin-top: 12px;
      padding: 0 0 3px;
      border-color: var(--tint);
      text-overflow: ellipsis;

      &:not(:focus) {
        color: color-mix(in srgb, var(--ink) 60%, transparent);
      }
    }

    .open {
      display: inline-block;
      margin-top: var(--unit);
    }
  `,
})
export class ShareDisc {
  protected readonly collection = inject(CollectionService);
  private readonly library = inject(MusicLibraryService);
  protected readonly title = itemTitle;
  protected readonly maxName = MAX_NAME;
  protected readonly maxNote = MAX_NOTE;
  protected readonly maxShared = MAX_SHARED;
  protected readonly local = ['localhost', '127.0.0.1'].includes(location.hostname);

  /** Without a system share sheet, Share could only copy, which Copy link already does. */
  protected readonly canShare = typeof navigator.share === 'function';
  protected readonly status = signal('');

  /** Always describes the disc as it is now. */
  protected readonly link = computed(() => {
    const { name, note, cover } = this.collection.details();
    const code = encodeDisc({
      name,
      note,
      cover: Math.max(
        0,
        this.collection.items().findIndex((i) => i.key === cover),
      ),
      entries: this.entries(),
    });
    return new URL(`disc#${code}`, document.baseURI).href;
  });
  protected readonly shortLink = computed(() => this.link().replace(/^https?:\/\//, ''));
  protected readonly localFiles = computed(() => this.entries().some((e) => e.kind === 'file'));

  private readonly entries = computed(() => this.collection.items().map((item) => this.entry(item)));

  protected set(field: 'name' | 'note' | 'cover', value: string): void {
    this.collection.describe({ [field]: value });
    this.status.set('');
  }

  protected async share(): Promise<void> {
    this.status.set('');
    // Rejects when the visitor closes the sheet, which is not an error.
    await navigator
      .share({ title: this.collection.details().name || 'A disc for you', url: this.link() })
      .catch(() => undefined);
  }

  protected async copy(): Promise<void> {
    this.status.set(await copyLink(this.link()));
  }

  /** The field shows a short address, and the whole one while it is selected to be copied by hand. */
  protected reveal(event: Event): void {
    const field = event.target as HTMLInputElement;
    field.value = this.link();
    field.select();
  }

  protected hide(event: Event): void {
    (event.target as HTMLInputElement).value = this.shortLink();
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
