import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ThemeToggle } from '../../shared/components/theme-toggle';
import { Disc } from '../player/components/disc';

/** Any unknown address, and a shared link that cannot be read. */
@Component({
  selector: 'app-not-found-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Disc, RouterLink, ThemeToggle],
  template: `
    <main>
      <header>
        <a class="link" routerLink="/"><span class="strong">1.2 m/s</span>, an audio object</a>
        <nav>
          <a class="link" routerLink="/" [state]="{ section: 'library' }">Library</a>
          <app-theme-toggle />
        </nav>
      </header>

      <app-disc state="empty" [discNumber]="null" [emptyNote]="['Error 404', 'Nothing is playing at this address']" />

      <section class="what">
        <p class="label">404</p>
        <h1 class="strong">There is no disc at this address</h1>
        <p>The link may be incomplete or the page has moved.</p>
      </section>
      <section class="next">
        <h2 class="label">What you can do</h2>
        <a class="link strong" routerLink="/">Open the player <span class="arrow right" aria-hidden="true">↓</span></a>
        <p>Ask for the shared link again</p>
        <p>Or make your own disc in 05 Your disc</p>
      </section>

      <p class="foot">Local files stay in your browser</p>
    </main>
  `,
  styleUrl: './not-found-page.scss',
})
export class NotFoundPage {}
