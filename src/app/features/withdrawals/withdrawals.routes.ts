import { Routes } from '@angular/router';

export const WITHDRAWALS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/my-withdrawals/my-withdrawals').then((m) => m.MyWithdrawalsPage),
  },
  {
    path: 'admin',
    pathMatch: 'full',
    redirectTo: '/admin/finance/withdrawals',
  },
];
