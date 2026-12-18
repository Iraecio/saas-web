import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { User } from '../../core/models/user.model';
import { AppStateService } from '../../core/services/app-state';
import { CreditsSearchPage } from './pages/credits/credits';
import { IssueCreditsPage } from './pages/issue-credits/issue-credits';
import { WalletDetailAdminPage } from './pages/wallet-detail/wallet-detail';

describe('Carteira no perfil do usuário', () => {
  const user = { id: 'u-1', name: 'Teste', email: 'teste@example.org', isActive: true } as User;
  let http: HttpTestingController;
  beforeEach(() => {
    const queryParamMap = convertToParamMap({ userId: 'outro', walletId: 'outra' });
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap }, queryParamMap: of(queryParamMap) },
        },
      ],
    });
    TestBed.inject(AppStateService).setUser({ role: 'SUPER_ADMIN' } as User);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('fixa o titular no extrato e respeita o total da página cheia', () => {
    const fixture = TestBed.createComponent(CreditsSearchPage);
    fixture.componentRef.setInput('ownerId', user.id);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#cs-user')).toBeNull();
    http
      .expectOne((r) => r.url.endsWith('/wallet/admin/credits?userId=u-1&offset=0&limit=20'))
      .flush({ items: Array.from({ length: 20 }, (_, id) => ({ id })), total: 20 });
    expect(fixture.componentInstance.hasMore()).toBe(false);
  });

  it('não mostra dados nem emite se a carteira pertence a outra conta', () => {
    const fixture = TestBed.createComponent(WalletDetailAdminPage);
    fixture.componentRef.setInput('user', user);
    fixture.detectChanges();
    http
      .expectOne((r) => r.url.endsWith('/wallet/admin/wallets/u-1'))
      .flush({ id: 'w-2', userId: 'u-2', ownerEmail: 'outra@example.org', ownerName: 'Outra' });
    expect(fixture.componentInstance.wallet()).toBeNull();
    expect(fixture.componentInstance.canIssue()).toBe(false);
    expect(fixture.componentInstance.error()).toContain('não corresponde');
  });

  it.each(['ACTIVE', 'ARCHIVED', 'BLOCKED'])(
    'restringe a emissão conforme estado %s',
    (accountStatus) => {
      const fixture = TestBed.createComponent(WalletDetailAdminPage);
      fixture.componentRef.setInput('user', user);
      fixture.detectChanges();
      http
        .expectOne((r) => r.url.endsWith('/wallet/admin/wallets/u-1'))
        .flush({
          id: 'w-1',
          userId: user.id,
          ownerEmail: user.email,
          ownerName: user.name,
          accountStatus,
        });
      expect(fixture.componentInstance.canIssue()).toBe(accountStatus === 'ACTIVE');
    },
  );

  it('distingue a primeira emissão de uma falha de consulta', () => {
    const fixture = TestBed.createComponent(WalletDetailAdminPage);
    fixture.componentRef.setInput('user', user);
    fixture.detectChanges();
    http
      .expectOne((r) => r.url.endsWith('/wallet/admin/wallets/u-1'))
      .flush({ message: 'Wallet não encontrada' }, { status: 404, statusText: 'Not Found' });
    expect(fixture.componentInstance.canIssue()).toBe(true);
    fixture.componentInstance.load();
    http
      .expectOne((r) => r.url.endsWith('/wallet/admin/wallets/u-1'))
      .flush({ message: 'Falha' }, { status: 500, statusText: 'Server Error' });
    expect(fixture.componentInstance.canIssue()).toBe(false);
  });

  it('valida quantidade, vincula o destinatário e bloqueia envio repetido', () => {
    const fixture = TestBed.createComponent(IssueCreditsPage);
    fixture.componentRef.setInput('recipient', user);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    page.form.patchValue({ amount: 1.5 });
    page.issue();
    http.expectNone((r) => r.method === 'POST');
    page.form.patchValue({ amount: 3, note: '  Teste  ' });
    page.issue();
    page.issue();
    const request = http.expectOne((r) => r.url.endsWith('/wallet/admin/issue'));
    expect(request.request.body).toMatchObject({
      toUserId: user.id,
      amount: 3,
      metadata: { description: 'Teste' },
    });
    request.flush({ message: 'Falha' }, { status: 409, statusText: 'Conflict' });
    expect(page.busy()).toBe(false);
    expect(page.form.value.amount).toBe(3);
  });
});
