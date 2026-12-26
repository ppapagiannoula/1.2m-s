import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { CATALOG_MESSAGES, CatalogError, CatalogSong, MUSIC_CATALOG } from '../models/catalog';
import { MixItem } from '../models/mix';
import { CollectionService } from '../services/collection.service';
import { PreviewPlayerService } from '../services/preview-player.service';
import { PreviewButton } from './preview-button';

type LibraryItem = Extract<MixItem, { kind: 'library' }>;

const MAX_CANDIDATES = 5;

/** A file name is a rough search term: drop track numbers, bracketed notes and separators. */
export const searchTerm = (title: string): string =>
  title
    .replace(/^\s*(\d{1,3}\s*[.)_-]|0\d\s)\s*/, '')
    .replace(/[([{][^)\]}]*[)\]}]/g, ' ')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim() || title;

/**
 * Finds the store version of an imported file, so a shared link can offer its preview. File names
 * mislead, so nothing is matched until the visitor picks a result.
 */
@Component({
  selector: 'app-match-song',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PreviewButton],
  template: `
    @if (item().match; as match) {
      <p>Shares as “{{ match.title }}” by {{ match.artist }}</p>
      <app-preview-button [song]="match" />
      @if (match.storeUrl) {
        <a class="link" target="_blank" rel="noopener noreferrer" [href]="match.storeUrl">Apple Music ↗</a>
      }
      <button type="button" class="link" (click)="collection.setMatch(item().key, undefined)">Remove match</button>
    } @else if (!open()) {
      <button
        type="button"
        class="link strong"
        [attr.aria-label]="'Find ' + item().title + ' on Apple Music'"
        (click)="start()"
      >
        Find on Apple Music
      </button>
    } @else {
      <form (submit)="search($event, query.value)">
        <input #query type="search" aria-label="Song and artist" [value]="term()" />
        <button type="submit" class="link strong">Search</button>
        <button type="button" class="link" (click)="close()">Cancel</button>
      </form>
      <p role="status">{{ message() }}</p>
      @if (results().length) {
        <ul>
          @for (song of results(); track song.id) {
            <li>
              <app-preview-button [song]="song" />
              <div>
                <p class="strong">{{ song.title }}</p>
                <p>{{ song.artist }}, {{ song.album }}</p>
              </div>
              <button
                type="button"
                class="link strong"
                [attr.aria-label]="'Use ' + song.title + ' by ' + song.artist"
                (click)="use(song)"
              >
                Use this
              </button>
            </li>
          }
        </ul>
        <p class="quiet">Previews provided courtesy of iTunes.</p>
      }
    }
  `,
  styles: `
    :host {
      --art: 36px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 12px;
      cursor: auto;
    }

    form {
      display: flex;
      flex: 1 1 100%;
      gap: 12px;
    }

    input {
      flex: 1;
      min-width: 0;
      border: 0;
      border-bottom: 1px solid var(--ink);
      border-radius: 0;
      background: transparent;
      color: inherit;
      font: inherit;
    }

    ul {
      flex: 1 1 100%;
    }

    li {
      display: flex;
      align-items: center;
      gap: 12px;
      padding-block: 4px;

      div {
        flex: 1;
        min-width: 0;
      }
    }

    .quiet {
      opacity: 0.65;
    }
  `,
})
export class MatchSong {
  readonly item = input.required<LibraryItem>();
  /** The row stops being draggable while this is open, so text in the field can be selected. */
  readonly openChange = output<boolean>();

  private readonly catalog = inject(MUSIC_CATALOG);
  private readonly preview = inject(PreviewPlayerService);
  protected readonly collection = inject(CollectionService);

  protected readonly open = signal(false);
  protected readonly term = signal('');
  protected readonly results = signal<readonly CatalogSong[]>([]);
  protected readonly message = signal('');
  private request: AbortController | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.request?.abort());
  }

  protected start(): void {
    this.term.set(searchTerm(this.item().title));
    this.setOpen(true);
    void this.find(this.term());
  }

  protected search(event: Event, term: string): void {
    event.preventDefault();
    this.term.set(term);
    void this.find(term);
  }

  protected use(song: CatalogSong): void {
    this.collection.setMatch(this.item().key, song);
    this.close(song.id);
  }

  protected close(keep?: number): void {
    this.request?.abort();
    const previewing = this.preview.songId();
    if (previewing !== keep && this.results().some((s) => s.id === previewing)) this.preview.stop();
    this.results.set([]);
    this.message.set('');
    this.setOpen(false);
  }

  private setOpen(open: boolean): void {
    this.open.set(open);
    this.openChange.emit(open);
  }

  private async find(term: string): Promise<void> {
    this.request?.abort();
    const request = (this.request = new AbortController());
    this.results.set([]);
    if (!term.trim()) return;
    this.message.set('Searching…');
    try {
      const songs = await this.catalog.songs(term.trim(), request.signal);
      if (request.signal.aborted) return;
      this.results.set(songs.slice(0, MAX_CANDIDATES));
      this.message.set(songs.length ? '' : 'No match found. The file will be shared by name only.');
    } catch (error) {
      if (request.signal.aborted) return;
      this.message.set(CATALOG_MESSAGES[error instanceof CatalogError ? error.kind : 'server']);
    }
  }
}
