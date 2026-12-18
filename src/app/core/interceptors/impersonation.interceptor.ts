import { HttpContextToken, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ImpersonationService } from '../services/impersonation';

export const AUTHENTICATED_PROFILE = new HttpContextToken(() => false);

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export const impersonationInterceptor: HttpInterceptorFn = (request, next) => {
  if (
    !request.url.startsWith(environment.apiUrl + '/') ||
    (request.method === 'GET' && request.context.get(AUTHENTICATED_PROFILE))
  ) {
    return next(request);
  }
  // Refresh and logout belong to the authenticated administrator, not the target.
  const path = request.url.slice(environment.apiUrl.length);
  if (request.method === 'POST' && (path === '/auth/refresh' || path === '/auth/logout')) {
    return next(request);
  }
  const inspection = inject(ImpersonationService);
  const token = inspection.token();
  if (!token) return next(request);
  if (MUTATING_METHODS.has(request.method)) {
    return throwError(
      () =>
        new Error(
          'A inspeção funciona somente em leitura. Volte ao superadmin para alterar dados.',
        ),
    );
  }
  return next(request.clone({ setHeaders: { 'X-Impersonation-Token': token } }));
};
