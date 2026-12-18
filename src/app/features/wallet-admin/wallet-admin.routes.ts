import { inject } from '@angular/core';
import { Router, Routes, RedirectFunction } from '@angular/router';

const legacy: RedirectFunction = ({ params, queryParams }) => {
  const router = inject(Router);
  const { section, walletId, userId, ...filters } = queryParams;
  const target = params['userId'] || userId;
  return router.createUrlTree(['/admin/users', target], {
    queryParams: {
      ...filters,
      tab: 'wallets',
      section: 'wallet',
      walletSection: section,
      walletId,
    },
  });
};
export const WALLET_ADMIN_ROUTES: Routes = [
  { path: 'wallets/:userId', pathMatch: 'full', redirectTo: legacy },
  {
    path: 'wallets',
    pathMatch: 'full',
    redirectTo: ({ queryParams }) =>
      inject(Router).createUrlTree(['/admin/users'], {
        queryParams: { ...queryParams, tab: 'wallets' },
      }),
  },
  { path: 'analytics', pathMatch: 'full', redirectTo: '/admin/reports' },
  {
    path: 'issue-credits',
    pathMatch: 'full',
    redirectTo: ({ queryParams }) =>
      inject(Router).createUrlTree(
        queryParams['userId']
          ? ['/admin/users', queryParams['userId']]
          : ['/admin/finance/credits/adjustments'],
        { queryParams: queryParams['userId'] ? { section: 'wallet', issue: 'true' } : {} },
      ),
  },
  ...Object.entries({
    '': '',
    credits: '/search',
    disputes: '/disputes',
    refunds: '/refunds',
    reconciliation: '/reconciliation',
    audit: '/audit',
  }).map(([path, suffix]) => ({
    path,
    pathMatch: 'full' as const,
    redirectTo: (({ queryParams }) =>
      inject(Router).createUrlTree(['/admin/finance/credits' + suffix], {
        queryParams,
      })) as RedirectFunction,
  })),
];
