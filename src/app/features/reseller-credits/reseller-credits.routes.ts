import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet, Routes } from '@angular/router';
import { roleGuard } from '../../core/guards/role.guard';
import { UiPageHeaderComponent } from '../../shared/ui/page-header/ui-page-header';

const sections = [
  {
    path: 'stock',
    title: 'Estoque',
    loadComponent: () => import('./pages/stock/stock').then((m) => m.CreditStockPage),
  },
  {
    path: 'purchases',
    title: 'Comprar créditos',
    loadComponent: () => import('./pages/purchases/purchases').then((m) => m.CreditPurchasesPage),
  },
  {
    path: 'sales',
    title: 'Vendas',
    loadComponent: () => import('./pages/sales/sales').then((m) => m.CreditSalesPage),
  },
  {
    path: 'pricing',
    title: 'Preços e pacotes',
    loadComponent: () => import('./pages/pricing/pricing').then((m) => m.ResellerPricingPage),
  },
] satisfies Routes;

@Component({
  imports: [UiPageHeaderComponent, RouterLink, RouterLinkActive, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-root mx-auto max-w-[90rem] space-y-5 p-4 sm:p-6">
      <ui-page-header title="Financeiro" />
      <nav
        aria-label="Financeiro da revenda"
        class="grid grid-cols-2 gap-1 rounded-lg border border-border bg-surface p-1 sm:flex"
      >
        @for (section of sections; track section.path) {
          <a
            [routerLink]="section.path"
            routerLinkActive="active"
            ariaCurrentWhenActive="page"
            class="flex min-h-11 items-center justify-center rounded-md px-2 text-center text-sm font-semibold text-muted transition-colors hover:bg-surface-subtle hover:text-brand focus-visible:outline-2 focus-visible:outline-brand sm:px-5 [&.active]:bg-brand-subtle [&.active]:text-brand"
          >
            {{ section.title }}
          </a>
        }
      </nav>
      <router-outlet />
    </div>
  `,
})
class ResellerFinancePage {
  readonly sections = sections;
}

export const RESELLER_CREDITS_ROUTES: Routes = [
  { path: 'admin-purchases', pathMatch: 'full', redirectTo: '/admin/finance/purchases' },
  {
    path: '',
    component: ResellerFinancePage,
    canActivateChild: [roleGuard(['RESELLER', 'RESELLER_MANAGER'])],
    children: [{ path: '', pathMatch: 'full', redirectTo: 'stock' }, ...sections],
  },
];
