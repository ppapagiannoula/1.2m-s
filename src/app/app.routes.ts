import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/player/pages/player-page').then((m) => m.PlayerPage),
  },
  {
    path: 'disc',
    loadComponent: () => import('./features/share/shared-disc-page').then((m) => m.SharedDiscPage),
  },
  {
    path: '**',
    loadComponent: () => import('./features/not-found/not-found-page').then((m) => m.NotFoundPage),
  },
];
