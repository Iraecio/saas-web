import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { roleGuard } from '../../core/guards/role.guard';
import { AppStateService } from '../../core/services/app-state';

const directoryGuard = roleGuard(['SUPER_ADMIN', 'RESELLER', 'RESELLER_MANAGER']);
const adminGuard = roleGuard(['SUPER_ADMIN', 'ADMIN']);

export const USERS_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    canMatch: [() => inject(AppStateService).userRole() === 'ADMIN'],
    canActivate: [adminGuard],
    loadComponent: () => import('./pages/list/users-list').then((m) => m.UsersListComponent),
  },
  {
    path: '',
    pathMatch: 'full',
    canActivate: [directoryGuard],
    loadComponent: () => import('./pages/directory/directory').then((m) => m.DirectoryPage),
  },
  {
    path: ':id/edit',
    canActivate: [adminGuard],
    loadComponent: () => import('./pages/edit/user-edit').then((m) => m.UserEditComponent),
  },
  {
    path: ':id/permissions',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./pages/permissions/permissions').then((m) => m.PermissionsPageComponent),
  },
  {
    path: ':id/new-order',
    canActivate: [roleGuard(['SUPER_ADMIN', 'ADMIN', 'RESELLER', 'RESELLER_MANAGER'])],
    loadComponent: () => import('../orders/pages/create/create').then((m) => m.OrderCreatePage),
  },
  {
    path: ':id',
    canActivate: [directoryGuard],
    loadComponent: () => import('./pages/directory/member').then((m) => m.MemberPage),
  },
];
