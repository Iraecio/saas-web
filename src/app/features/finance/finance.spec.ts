import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { FinanceList, csvCell, periodParams } from './finance-list';
import { AdminWithdrawalsPage } from '../withdrawals/pages/admin-withdrawals/admin-withdrawals';
import { AdminCreditPurchasesPage } from '../reseller-credits/pages/admin-purchases/admin-purchases';
import { AppStateService } from '../../core/services/app-state';
import { User } from '../../core/models/user.model';
import { CreditPurchase } from '../../core/models/reseller-credit.model';
import { WithdrawalRequest } from '../../core/models/withdrawal.model';

describe('Financeiro administrativo', () => {
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { queryParamMap: of(convertToParamMap({ status: 'REVIEW' })) },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('usa o dia local completo e protege fórmulas na exportação', () => {
    expect(periodParams('2026-12-31', '2026-12-31')).toEqual({
      from: new Date(2026, 11, 31).toISOString(),
      until: new Date(2027, 0, 1).toISOString(),
    });
    expect(csvCell(' =2+2')).toBe('"\' =2+2"');
  });
  it('cancela a consulta anterior, filtra no servidor e impede intervalos inválidos', () => {
    const list = TestBed.runInInjectionContext(
      () =>
        new FinanceList<string, { items: string[]; total: number }>(
          '/example',
          { REVIEW: 'Revisar' },
          '',
        ),
    );
    const first = http.expectOne((r) => r.params.get('review') === 'true');
    list.search.set('Teste');
    list.load(2);
    expect(first.cancelled).toBe(true);
    http
      .expectOne((r) => r.params.get('search') === 'Teste' && r.params.get('page') === '2')
      .flush({ items: ['a'], total: 41 });
    expect(list.pages()).toBe(3);
    list.start.set('2026-12-12');
    list.end.set('2026-12-01');
    list.load();
    expect(list.error()).toContain('data final');
  });
  it.each(['ADMIN', 'SUPER_ADMIN'] as const)('respeita a revisão para %s', (role) => {
    TestBed.inject(AppStateService).setUser({ role } as User);
    const page = TestBed.createComponent(AdminCreditPurchasesPage).componentInstance;
    http
      .expectOne(
        (r) =>
          r.url.endsWith('/admin/credit-purchases') &&
          r.params.has('review') === (role === 'SUPER_ADMIN'),
      )
      .flush({ items: [], total: 0 });
    expect(
      page.canApprove({
        id: 'purchase-1',
        status: 'PENDING_PAYMENT',
        paymentTransactions: [{ status: 'AWAITING_REVIEW', id: 't' }],
      } as CreditPurchase),
    ).toBe(role === 'SUPER_ADMIN');
  });
  it('bloqueia envio duplicado e mantém dados após erro ao confirmar saque', () => {
    const page = TestBed.createComponent(AdminWithdrawalsPage).componentInstance;
    const row = { id: 'w', status: 'PROCESSING' } as WithdrawalRequest;
    http.expectOne((r) => r.url.endsWith('/withdrawals')).flush({ items: [row], total: 1 });
    page.open(row);
    page.reference.set(' PIX-1 ');
    page.proof.set(new File(['test'], 'proof.pdf', { type: 'application/pdf' }));
    page.submit();
    page.submit();
    const request = http.expectOne((r) => r.url.endsWith('/withdrawals/w/complete'));
    expect(request.request.body.get('paymentReference')).toBe('PIX-1');
    expect(request.request.body.get('file').name).toBe('proof.pdf');
    request.flush({ message: 'Erro de teste' }, { status: 409, statusText: 'Conflict' });
    expect(page.busy()).toBe(false);
    expect(page.selected()).toBe(row);
  });
});
