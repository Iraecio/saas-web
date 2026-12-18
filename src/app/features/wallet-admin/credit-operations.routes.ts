import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Routes, RouterLink, RouterOutlet, RouterLinkActive } from '@angular/router';

@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ` <nav aria-label="Operações de créditos" class="flex flex-wrap gap-2">
      @for (item of links; track item.path) {
        <a
          [routerLink]="item.path || '/admin/finance/credits'"
          routerLinkActive="active"
          ariaCurrentWhenActive="page"
          [routerLinkActiveOptions]="{ exact: !item.path }"
          class="rounded-md px-3 py-2 text-sm font-medium text-muted hover:bg-surface-subtle [&.active]:bg-brand-subtle [&.active]:text-brand"
          >{{ item.label }}</a
        >
      }
    </nav>
    <router-outlet />`,
})
class CreditOperations {
  readonly links = [
    { path: '', label: 'Saldos e reservas' },
    { path: 'search', label: 'Buscar créditos' },
    { path: 'disputes', label: 'Disputas' },
    { path: 'refunds', label: 'Estornos' },
    { path: 'reconciliation', label: 'Conciliação' },
    { path: 'audit', label: 'Auditoria' },
    { path: 'adjustments', label: 'Ajustes' },
  ];
}
export const CREDIT_OPERATIONS_ROUTES: Routes = [
  {
    path: '',
    component: CreditOperations,
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./pages/overview/overview').then((m) => m.WalletOverviewPage),
      },
      {
        path: 'search',
        loadComponent: () => import('./pages/credits/credits').then((m) => m.CreditsSearchPage),
      },
      {
        path: 'disputes',
        loadComponent: () => import('./pages/disputes/disputes').then((m) => m.DisputesAdminPage),
      },
      {
        path: 'refunds',
        loadComponent: () => import('./pages/refunds/refunds').then((m) => m.RefundsAdminPage),
      },
      {
        path: 'reconciliation',
        loadComponent: () =>
          import('./pages/reconciliation/reconciliation').then((m) => m.ReconciliationPage),
      },
      {
        path: 'audit',
        loadComponent: () => import('./pages/audit-log/audit-log').then((m) => m.AuditLogPage),
      },
      {
        path: 'adjustments',
        loadComponent: () =>
          import('./pages/issue-credits/issue-credits').then((m) => m.IssueCreditsPage),
      },
    ],
  },
];
