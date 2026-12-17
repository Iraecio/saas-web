import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { roleGuard } from '../../core/guards/role.guard';

export const PROFESSIONALS_ROUTES: Routes = [
  {
    path: 'my-services',
    canActivate: [roleGuard(['VOICE_ACTOR', 'PRODUCER'])],
    loadComponent: () => import('./pages/my-services/my-services').then((m) => m.MyServicesPage),
  },
  { path: 'network', pathMatch: 'full', redirectTo: '/admin/users?tab=catalog' },
  { path: '', pathMatch: 'full', redirectTo: '/admin/users?tab=professionals' },
  {
    path: ':userId',
    redirectTo: ({ params, queryParams }) =>
      inject(Router).createUrlTree(['/admin/users', params['userId']], {
        queryParams: { ...queryParams, tab: 'professionals' },
      }),
  },
];
