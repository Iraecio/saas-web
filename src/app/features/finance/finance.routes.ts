import { roleGuard } from '../../core/guards/role.guard';
import { AppStateService } from '../../core/services/app-state';
import { ImpersonationService } from '../../core/services/impersonation';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Routes, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { UiPageHeaderComponent } from '../../shared/ui/page-header/ui-page-header';

@Component({
  imports: [UiPageHeaderComponent, RouterLink, RouterLinkActive, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ` <div class="page-root space-y-5 p-4 sm:p-6">
    <ui-page-header
      title="Financeiro"
      description="Acompanhe compras das revendas e pagamentos aos profissionais."
    />
    <nav
      aria-label="Seções financeiras"
      class="flex flex-wrap gap-x-4 sm:gap-x-6 border-b border-border"
    >
      @for (tab of tabs; track tab.path) {
        <a
          [routerLink]="tab.path || '/admin/finance'"
          routerLinkActive="active"
          ariaCurrentWhenActive="page"
          [routerLinkActiveOptions]="{ exact: !tab.path }"
          class="border-b-2 border-transparent py-3 text-sm font-semibold text-muted hover:text-brand [&.active]:border-brand [&.active]:text-brand"
          >{{ tab.label }}</a
        >
      }
    </nav>
    <router-outlet />
  </div>`,
})
class FinancePage {
  private readonly role =
    inject(ImpersonationService).effectiveRole() ?? inject(AppStateService).userRole();
  readonly tabs = [
    { path: '', label: 'Visão geral' },
    { path: 'purchases', label: 'Compras de créditos' },
    { path: 'withdrawals', label: 'Saques' },
    ...(this.role === 'SUPER_ADMIN' ? [{ path: 'credits', label: 'Créditos' }] : []),
  ];
}
export const FINANCE_ROUTES: Routes = [
  {
    path: '',
    component: FinancePage,
    children: [
      {
        path: 'credits',
        canActivate: [roleGuard(['SUPER_ADMIN'])],
        loadChildren: () =>
          import('../wallet-admin/credit-operations.routes').then(
            (m) => m.CREDIT_OPERATIONS_ROUTES,
          ),
      },
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./overview').then((m) => m.FinanceOverview),
      },
      {
        path: 'purchases',
        loadComponent: () =>
          import('../reseller-credits/pages/admin-purchases/admin-purchases').then(
            (m) => m.AdminCreditPurchasesPage,
          ),
      },
      {
        path: 'withdrawals',
        loadComponent: () =>
          import('../withdrawals/pages/admin-withdrawals/admin-withdrawals').then(
            (m) => m.AdminWithdrawalsPage,
          ),
      },
    ],
  },
];
