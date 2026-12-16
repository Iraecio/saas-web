import { inject } from '@angular/core';
import { CanActivateChildFn, PRIMARY_OUTLET, Router } from '@angular/router';
import { AppStateService } from '../services/app-state';

export const professionalApplicantGuard: CanActivateChildFn = (_route, state) => {
  if (!inject(AppStateService).isProfessionalApplicant()) return true;

  const router = inject(Router);
  const segments = router.parseUrl(state.url).root.children[PRIMARY_OUTLET]?.segments;
  const path = segments?.map((segment) => segment.path).join('/');
  if (path === 'admin/role-requests/new' || path === 'admin/role-requests/my') return true;

  return router.createUrlTree(['/admin/role-requests/new']);
};
