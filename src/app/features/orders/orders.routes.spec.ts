import { TestBed } from '@angular/core/testing';
import { CanActivateFn, provideRouter, Router, UrlTree } from '@angular/router';
import { UserRole } from '../../core/models/user.model';
import { AppStateService } from '../../core/services/app-state';
import { ImpersonationService } from '../../core/services/impersonation';
import { ORDERS_ROUTES } from './orders.routes';

describe('rotas de pedidos', () => {
  function open(role: UserRole, path = 'new') {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AppStateService, useValue: { user: () => ({ role }) } },
        { provide: ImpersonationService, useValue: { effectiveRole: () => null } },
      ],
    });
    const guard = ORDERS_ROUTES.find((route) => route.path === path)!
      .canActivate![0] as CanActivateFn;
    return TestBed.runInInjectionContext(() => guard({} as never, {} as never));
  }

  it.each<UserRole>([
    'RESELLER',
    'RESELLER_MANAGER',
    'VOICE_ACTOR',
    'PRODUCER',
    'ADMIN',
    'SUPER_ADMIN',
  ])('devolve %s ao painel', (role) => {
    const result = open(role) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(result)).toBe('/admin/dashboard');
  });

  it('abre para o cliente', () => {
    expect(open('CLIENT')).toBe(true);
  });

  describe.each(['manage', 'manage/:id'])('gestão em %s', (path) => {
    it.each<UserRole>(['SUPER_ADMIN', 'RESELLER', 'RESELLER_MANAGER'])('abre para %s', (role) => {
      expect(open(role, path)).toBe(true);
    });

    it.each<UserRole>(['ADMIN', 'CLIENT', 'VOICE_ACTOR', 'PRODUCER'])(
      'não abre para %s',
      (role) => {
        expect(open(role, path)).not.toBe(true);
      },
    );
  });
});
