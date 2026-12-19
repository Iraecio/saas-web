import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppStateService } from '../../core/services/app-state';
import { SidebarComponent } from '../../shared/components/sidebar/sidebar';
import { UiDialogService } from '../../shared/ui/dialog/dialog';
import type { Member } from '../users/pages/directory/models';
import { CreditSalesPage } from './pages/sales/sales';
import { RESELLER_CREDITS_ROUTES } from './reseller-credits.routes';

@Component({ template: '' })
class OtherPage {}

describe('Financeiro da revenda', () => {
  let http: HttpTestingController;
  const confirm = vi.fn(() => of(true));
  const root = '/admin/reseller-credits';
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'admin/reseller-credits', children: RESELLER_CREDITS_ROUTES },
          { path: 'admin/dashboard', component: OtherPage },
          { path: 'admin/finance/purchases', component: OtherPage },
        ]),
        { provide: UiDialogService, useValue: { confirm } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(AppStateService).setUser({
      id: 'actor',
      email: 'actor@example.com',
      role: 'RESELLER',
    });
  });
  afterEach(() => http.verify());

  it.each(['RESELLER', 'RESELLER_MANAGER'] as const)(
    'abre apenas o estoque pelo menu único de %s',
    async (role) => {
      TestBed.inject(AppStateService).setUser({ id: 'actor', email: 'actor@example.com', role });
      const menu = TestBed.createComponent(SidebarComponent).componentInstance.menuItems();
      expect(menu.filter((item) => item.route.startsWith(root))).toEqual([
        expect.objectContaining({ label: 'Financeiro', route: root }),
      ]);
      const harness = await RouterTestingHarness.create(root);
      expect(TestBed.inject(Router).url).toBe(root + '/stock');
      expect(harness.routeNativeElement?.querySelectorAll('nav a')).toHaveLength(4);
      http
        .expectOne((r) => r.url.endsWith('/stock/management'))
        .flush({
          summary: { marginCents: 0, revenueCents: 0 },
          lots: [],
          movements: { items: [] },
        });
    },
  );

  it.each(['ADMIN', 'SUPER_ADMIN', 'CLIENT'] as const)(
    'não libera vendas para %s',
    async (role) => {
      TestBed.inject(AppStateService).setUser({ id: 'actor', email: 'actor@example.com', role });
      await RouterTestingHarness.create(root + '/sales');
      expect(TestBed.inject(Router).url).toBe('/admin/dashboard');
    },
  );

  it('mantém o redirecionamento das compras administrativas', async () => {
    TestBed.inject(AppStateService).setUser({
      id: 'actor',
      email: 'actor@example.com',
      role: 'ADMIN',
    });
    await RouterTestingHarness.create(root + '/admin-purchases');
    expect(TestBed.inject(Router).url).toBe('/admin/finance/purchases');
  });

  it('atualiza só pacotes ao filtrar sem recarregar histórico ou preço', async () => {
    const harness = await RouterTestingHarness.create(root + '/pricing');
    http
      .expectOne((r) => r.url.endsWith('/pricing/overview'))
      .flush({ platformCost: { unitPriceCents: 100 } });
    http
      .expectOne((r) => r.url.endsWith('/pricing/packages'))
      .flush({ items: [], meta: { total: 0, totalPages: 0 } });
    http.expectOne((r) => r.url.endsWith('/pricing/history')).flush({ items: [] });
    await harness.navigateByUrl(root + '/pricing?status=active');
    http
      .expectOne((r) => r.url.endsWith('/pricing/packages') && r.params.get('status') === 'active')
      .flush({ items: [], meta: { total: 0, totalPages: 0 } });
  });

  it('busca apenas clientes ativos e descarta a consulta anterior', async () => {
    const page = TestBed.createComponent(CreditSalesPage).componentInstance;
    http.expectOne((r) => r.url.endsWith('/credits/sales')).flush([]);
    vi.useFakeTimers();
    try {
      page.search('ana');
      await vi.advanceTimersByTimeAsync(300);
      const first = http.expectOne((r) => r.params.get('search') === 'ana');
      page.search('anabela');
      expect(first.cancelled).toBe(true);
      await vi.advanceTimersByTimeAsync(300);
      const query = http.expectOne((r) => r.url.endsWith('/user-directory'));
      expect(query.request.params.get('role')).toBe('CLIENT');
      expect(query.request.params.get('status')).toBe('active');
      expect(query.request.params.get('search')).toBe('anabela');
      query.flush({
        items: [
          { id: '1', role: 'CLIENT', isActive: true },
          { id: '2', role: 'CLIENT', isActive: false },
        ],
      });
      expect(page.matches()?.map((user) => user.id)).toEqual(['1']);
    } finally {
      vi.useRealTimers();
    }
  });

  it('pagina vendas, invalida seleção editada e só envia uma venda confirmada', () => {
    const page = TestBed.createComponent(CreditSalesPage).componentInstance;
    http.expectOne((r) => r.url.endsWith('/credits/sales')).flush({ items: [], total: 21 });
    expect(page.pages()).toBe(2);
    const client = { id: 'account', profileId: 'profile', email: 'cliente@example.com' } as Member;
    page.choose(client);
    page.search('');
    page.sell();
    page.choose(client);
    page.amount = 1.5;
    page.sell();
    expect(confirm).not.toHaveBeenCalled();
    page.amount = 3;
    confirm.mockReturnValueOnce(of(false));
    page.sell();
    http.expectNone((r) => r.method === 'POST');
    page.sell();
    page.sell();
    const request = http.expectOne((r) => r.url.endsWith('/credits/sell'));
    expect(request.request.body).toEqual({ clientId: 'account', creditAmount: 3 });
    request.flush({});
    expect(page.saving()).toBe(false);
    expect(page.client()).toBeNull();
    http.expectOne((r) => r.url.endsWith('/credits/sales')).flush([]);
  });
});
