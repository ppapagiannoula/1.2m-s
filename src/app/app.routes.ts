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
  { path: '**', redirectTo: '' },
];
