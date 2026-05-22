import { Routes } from '@angular/router';
import { streamAccessGuard } from './core/guards/stream-access.guard';

export const routes: Routes = [
  {
    path: 'portal',
    loadComponent: () => import('./features/portal/portal.component').then(m => m.PortalComponent)
  },
  {
    path: 'dashboard',
    loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent),
    canActivate: [streamAccessGuard]
  },
  {
    path: '',
    redirectTo: 'portal',
    pathMatch: 'full'
  },
  {
    path: '**',
    redirectTo: 'portal'
  }
];
