import { Routes } from '@angular/router';
import { roleGuard } from '../../core/guards/role.guard';

export const ORDERS_ROUTES: Routes = [
  {
    // A API limita a revenda e o gestor aos pedidos da própria rede.
    path: 'manage',
    canActivate: [roleGuard(['SUPER_ADMIN', 'RESELLER', 'RESELLER_MANAGER'])],
    loadComponent: () => import('./pages/admin-list/admin-list').then((m) => m.OrderAdminListPage),
  },
  {
    path: 'manage/:id',
    canActivate: [roleGuard(['SUPER_ADMIN', 'RESELLER', 'RESELLER_MANAGER'])],
    loadComponent: () =>
      import('./pages/admin-detail/admin-detail').then((m) => m.OrderAdminDetailPage),
  },
  {
    path: '',
    loadComponent: () => import('./pages/list/list').then((m) => m.OrdersListPage),
  },
  {
    path: 'new',
    // Só o cliente pede por conta própria; os demais papéis autorizados usam users/:id/new-order.
    canActivate: [roleGuard(['CLIENT'])],
    loadComponent: () => import('./pages/create/create').then((m) => m.OrderCreatePage),
  },
  {
    path: ':id',
    loadComponent: () => import('./pages/detail/detail').then((m) => m.OrderDetailPage),
  },
];
