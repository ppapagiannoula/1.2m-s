import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SectionHeading } from '../../../shared/components/section-heading';
import { CatalogSearch } from './catalog-search';
import { SongCollection } from './song-collection';

/** Section 05: build a disc from Apple Music and the library, then share it. */
@Component({
  selector: 'app-discover-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SectionHeading, CatalogSearch, SongCollection],
  template: `
    <app-section-heading number="05" title="Your disc" />
    <div class="layout">
      <app-catalog-search />
      <app-song-collection id="collection" />
    </div>
  `,
  styles: `
    @use 'mixins' as m;

    :host {
      display: block;
    }

    .layout {
      @include m.page-grid;
      row-gap: var(--section-gap);
      margin-top: var(--rule-gap);
      align-items: start;
    }

    app-catalog-search,
    app-song-collection {
      grid-column: 1 / -1;
    }

    @include m.from(m.$tablet) {
      app-catalog-search {
        grid-column: 1 / span 7;
      }

      app-song-collection {
        grid-column: 8 / -1;
        position: sticky;
        top: var(--margin);
        max-height: calc(100svh - 2 * var(--margin));
        overflow-y: auto;
        scrollbar-width: thin;
        padding-bottom: 96px; // Room for the preview bar.
      }
    }

    @include m.from(m.$desktop) {
      app-song-collection {
        grid-column: 9 / -1;
      }
    }
  `,
})
export class DiscoverSection {}
