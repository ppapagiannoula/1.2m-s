import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/player/pages/player-page').then((m) => m.PlayerPage),
  },
  { path: '**', redirectTo: '' },
];
