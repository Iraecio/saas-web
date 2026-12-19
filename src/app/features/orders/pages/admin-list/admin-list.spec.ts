import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { UserRole } from '../../../../core/models/user.model';
import { AppStateService } from '../../../../core/services/app-state';
import { OrderAdminService } from '../../services/order-admin';
import { OrderAdminListPage } from './admin-list';

describe('OrderAdminListPage', () => {
  function render(role: UserRole): HTMLElement {
    const order = {
      id: 'order-123',
      status: 'PENDING',
      resellerId: 'r-1',
      client: { id: 'c-1', name: 'Maria', email: 'maria@example.test' },
      lineItems: [],
      createdAt: '2026-12-01T10:00:00Z',
      updatedAt: '2026-12-01T10:00:00Z',
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AppStateService, useValue: { isReseller: () => role !== 'SUPER_ADMIN' } },
        {
          provide: OrderAdminService,
          useValue: {
            list: () => of({ items: [order], total: 1, page: 1, limit: 25, totalPages: 1 }),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(OrderAdminListPage);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it.each<UserRole>(['RESELLER', 'RESELLER_MANAGER'])(
    'mostra a %s os pedidos da rede, sem a origem',
    (role) => {
      const page = render(role);
      expect(page.textContent).toContain('Gestão de pedidos');
      expect(page.textContent).toContain('clientes da sua revenda');
      expect(page.textContent).toContain('Maria');
      expect(page.textContent).not.toContain('Origem');
      expect(page.querySelector('[name="origin"]')).toBeNull();
    },
  );

  it('mantém a visão global e a origem para o superadmin', () => {
    const page = render('SUPER_ADMIN');
    expect(page.textContent).toContain('Visão global');
    expect(page.querySelector('[name="origin"]')).not.toBeNull();
  });
});
