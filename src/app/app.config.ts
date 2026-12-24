import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { MUSIC_CATALOG } from './features/discover/models/catalog';
import { ItunesCatalogService } from './features/discover/services/itunes-catalog.service';
import { MUSIC_PROVIDERS } from './features/library/models/music-provider';
import { SampleMusicProvider } from './features/library/services/sample-music.provider';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    { provide: MUSIC_CATALOG, useClass: ItunesCatalogService },
    { provide: MUSIC_PROVIDERS, useClass: SampleMusicProvider, multi: true },
  ],
};
