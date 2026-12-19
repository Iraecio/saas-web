import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AccessPolicyService } from '../../../../core/services/access-policy';
import { AppStateService } from '../../../../core/services/app-state';
import { ApiService } from '../../../../core/services/api';
import { NotificationService } from '../../../../core/services/notification';
import { PronunciationService } from '../../../pronunciations/services/pronunciation';
import { ServiceCatalogService } from '../../../services/services/service-catalog';
import { StorageService } from '../../../storage/services/storage';
import { OrderCreatePage } from './create';

describe('OrderCreatePage', () => {
  const profile = { id: 'profile-id', userId: 'user-id', scope: 'GLOBAL' };
  const service = { id: 'service-id', scope: 'GLOBAL', isActive: true, maxDurationSeconds: 30 };

  function setup(type: 'VOICE' | 'PRODUCTION') {
    const notify = { success: vi.fn(), error: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ApiService, useValue: { get: () => of({ items: [profile] }) } },
        { provide: ServiceCatalogService, useValue: { list: () => of([service]) } },
        { provide: PronunciationService, useValue: { list: () => of([]) } },
        { provide: AccessPolicyService, useValue: { blockedByPolicy: () => false } },
        { provide: StorageService, useValue: {} },
        { provide: NotificationService, useValue: notify },
        { provide: Router, useValue: { navigate: vi.fn() } },
      ],
    });
    const page = TestBed.runInInjectionContext(() => new OrderCreatePage());
    page.selectType(type);
    page.selectProfessional(profile.id);
    page.updateBriefing('Texto do pedido');
    if (type === 'PRODUCTION') page.selectService(service.id);
    return { page, notify, http: TestBed.inject(HttpTestingController) };
  }

  it('não combina saldos globais e particulares', () => {
    const { page } = setup('VOICE');
    page.balance.set({
      availableCredits: 1005,
      globalCredits: 1000,
      networkCredits: 5,
      frozenCredits: 0,
      expiredCredits: 0,
    });
    const selected = page.selectedService()!;
    page.compatibleServices.set([{ ...selected, scope: 'PARTICULAR', creditCost: 6 }]);
    expect(page.eligibleBalance()).toBe(5);
    expect(page.canSubmit()).toBe(false);
    page.compatibleServices.set([{ ...selected, scope: 'GLOBAL', creditCost: 6 }]);
    expect(page.eligibleBalance()).toBe(1000);
    expect(page.canSubmit()).toBe(true);
    page.balance.set({
      availableCredits: 1005,
      globalCredits: 5,
      networkCredits: 1000,
      frozenCredits: 0,
      expiredCredits: 0,
    });
    expect(page.canSubmit()).toBe(false);
  });

  for (const type of ['VOICE', 'PRODUCTION'] as const) {
    it(`envia o ID do usuário, não o do perfil, em pedidos de ${type}`, () => {
      const { page, http } = setup(type);
      page.selectedPronunciations.set({ 'pronunciation-id': undefined });
      page.submit();

      const request = http.expectOne((req) => req.method === 'POST' && req.url.endsWith('/orders'));
      expect(request.request.body.items).toEqual([
        {
          ref: 'service',
          professionalId: profile.userId,
          serviceId: service.id,
          briefingText: 'Texto do pedido',
          pronunciations: [{ clientPronunciationId: 'pronunciation-id' }],
        },
      ]);
      request.flush({ id: 'order-id' });
      http.verify();
    });
  }

  it.each([
    ['Saldo insuficiente: 0 créditos disponíveis, 5 necessários'],
    ['Profissional incompatível: o serviço exige VOICE_ACTOR, mas o profissional é PRODUCER'],
    ['Serviço inativo'],
  ])('mostra o motivo do 422 informado pela API: %s', (message) => {
    const { page, notify, http } = setup('VOICE');
    page.submit();
    http
      .expectOne((req) => req.url.endsWith('/orders'))
      .flush(
        { success: false, statusCode: 422, message, path: '/v1/orders' },
        { status: 422, statusText: 'Unprocessable Entity' },
      );
    expect(notify.error).toHaveBeenCalledWith(message);
    expect(page.submitting()).toBe(false);
    expect(page.briefingText()).toBe('Texto do pedido');
    expect(page.canSubmit()).toBe(true);
    http.verify();
  });

  it('não atribui o erro ao profissional quando o 422 vem sem motivo', () => {
    const { page, notify, http } = setup('PRODUCTION');
    page.submit();
    http
      .expectOne((req) => req.url.endsWith('/orders'))
      .flush({ message: '  ' }, { status: 422, statusText: 'Unprocessable Entity' });
    expect(notify.error).toHaveBeenCalledWith('Não foi possível validar o pedido.');
    http.verify();
  });

  describe('em nome de um cliente', () => {
    const base = '/orders/on-behalf/client-id';

    function open(role: 'RESELLER' | 'RESELLER_MANAGER' | 'ADMIN' | 'SUPER_ADMIN') {
      const navigate = vi.fn();
      TestBed.configureTestingModule({
        providers: [
          provideHttpClient(),
          provideHttpClientTesting(),
          { provide: AccessPolicyService, useValue: { blockedByPolicy: () => false } },
          { provide: AppStateService, useValue: { userRole: () => role } },
          { provide: StorageService, useValue: {} },
          { provide: NotificationService, useValue: { success: vi.fn(), error: vi.fn() } },
          { provide: Router, useValue: { navigate } },
          {
            provide: ActivatedRoute,
            useValue: { snapshot: { paramMap: convertToParamMap({ id: 'client-id' }) } },
          },
        ],
      });
      const page = TestBed.runInInjectionContext(() => new OrderCreatePage());
      return { page, navigate, http: TestBed.inject(HttpTestingController) };
    }

    const context = {
      client: { id: 'client-id', name: 'Maria', email: 'maria@example.test' },
      balance: { globalCredits: 50, networkCredits: 0 },
      voiceActors: { items: [profile] },
      producers: { items: [] },
      services: [
        { ...service, professionalRole: 'VOICE_ACTOR', creditCost: 5 },
        { ...service, id: 'outro', professionalRole: 'PRODUCER', creditCost: 5 },
      ],
      pronunciations: { items: [] },
    };

    it.each([
      ['RESELLER', ['/admin/orders/manage', 'order-id']],
      ['RESELLER_MANAGER', ['/admin/orders/manage', 'order-id']],
      ['ADMIN', ['/admin/orders', 'order-id']],
      ['SUPER_ADMIN', ['/admin/orders/manage', 'order-id']],
    ] as const)('%s usa o saldo e o catálogo do cliente', (role, destination) => {
      const { page, navigate, http } = open(role);
      http.expectOne((req) => req.url.endsWith(`${base}/context`)).flush(context);
      expect(page.client()?.name).toBe('Maria');
      page.selectProfessional(profile.id);
      page.updateBriefing('Texto do pedido');
      expect(page.compatibleServices().map((item) => item.id)).toEqual([service.id]);
      expect(page.eligibleBalance()).toBe(50);
      page.submit();
      page.submit();
      const request = http.expectOne((req) => req.method === 'POST' && req.url.endsWith(base));
      expect(request.request.body.items[0].professionalId).toBe(profile.userId);
      request.flush({ id: 'order-id' });
      expect(navigate).toHaveBeenCalledWith(destination);
      // Nada do saldo, catálogo ou biblioteca de quem está pedindo é consultado.
      http.verify();
    });

    it.each([
      ['RESELLER_MANAGER', ['/admin/users', 'client-id']],
      ['ADMIN', ['/admin/users']],
    ] as const)('%s cancela e volta para uma tela que pode abrir', (role, destination) => {
      const { page, navigate } = open(role);
      page.cancel();
      expect(navigate).toHaveBeenCalledWith(destination);
    });

    it('mostra por que o cliente não pode receber o pedido', () => {
      const { page, http } = open('RESELLER');
      http
        .expectOne((req) => req.url.endsWith(`${base}/context`))
        .flush(
          { message: 'A conta deste cliente está bloqueada.' },
          { status: 403, statusText: 'Forbidden' },
        );
      expect(page.contextError()).toBe('A conta deste cliente está bloqueada.');
      expect(page.canSubmit()).toBe(false);
    });
  });
});
