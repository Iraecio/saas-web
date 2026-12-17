import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { ApiService } from '../../../../core/services/api';
import { AppStateService } from '../../../../core/services/app-state';
import { AccessPolicyPage } from './access-policy';

describe('Gestão de permissões', () => {
  function setup(role: string) {
    const api = {
      get: vi.fn((endpoint: string) =>
        endpoint === '/access-policy/users'
          ? of({ users: [{ id: 'abc', email: 'cliente@example.test' }], more: false })
          : of([
              {
                key: 'OrderController.create',
                label: 'Criar pedido',
                routes: ['POST /orders'],
                editable: true,
                rule: null,
                roleRule: null,
                allowed: true,
              },
            ]),
      ),
      put: vi.fn(() => of({})),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: ApiService, useValue: api },
        { provide: AppStateService, useValue: { userRole: () => role } },
      ],
    });
    const fixture = TestBed.createComponent(AccessPolicyPage);
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    function select(index: number, value: string) {
      const field = page.querySelectorAll('select')[index];
      field.value = value;
      field.dispatchEvent(new Event('change'));
      fixture.detectChanges();
    }
    return { api, page, select };
  }

  it('altera o padrão do papel selecionado', () => {
    const { api, select } = setup('SUPER_ADMIN');
    select(1, 'CLIENT');
    select(2, 'deny');
    expect(api.put).toHaveBeenCalledWith('/access-policy/roles/CLIENT/OrderController.create', {
      decision: 'deny',
    });
  });

  it('oferece à revenda apenas edição individual', () => {
    const { api, page, select } = setup('RESELLER');
    expect(page.textContent).not.toContain('Configurar por');
    select(0, 'abc');
    select(1, 'deny');
    expect(api.put).toHaveBeenCalledWith('/access-policy/users/abc/OrderController.create', {
      decision: 'deny',
    });
  });
});
