import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AccessPolicyService } from '../../../../core/services/access-policy';
import { ApiService } from '../../../../core/services/api';
import { NotificationService } from '../../../../core/services/notification';
import { PronunciationService } from '../../../pronunciations/services/pronunciation';
import { ServiceCatalogService } from '../../../services/services/service-catalog';
import { StorageService } from '../../../storage/services/storage';
import { OrderCreatePage } from './create';

describe('OrderCreatePage', () => {
  for (const type of ['VOICE', 'PRODUCTION'] as const) {
    it(`envia o ID do usuário, não o do perfil, em pedidos de ${type}`, () => {
      const profile = { id: 'profile-id', userId: 'user-id', scope: 'GLOBAL' };
      const service = { id: 'service-id', scope: 'GLOBAL', isActive: true, maxDurationSeconds: 30 };
      TestBed.configureTestingModule({
        providers: [
          provideHttpClient(),
          provideHttpClientTesting(),
          { provide: ApiService, useValue: { get: () => of({ items: [profile] }) } },
          { provide: ServiceCatalogService, useValue: { list: () => of([service]) } },
          { provide: PronunciationService, useValue: { list: () => of([]) } },
          { provide: AccessPolicyService, useValue: { blockedByPolicy: () => false } },
          { provide: StorageService, useValue: {} },
          { provide: NotificationService, useValue: { success: vi.fn() } },
          { provide: Router, useValue: { navigate: vi.fn() } },
        ],
      });
      const page = TestBed.runInInjectionContext(() => new OrderCreatePage());
      page.selectType(type);
      page.selectProfessional(profile.id);
      page.updateBriefing('Texto do pedido');
      if (type === 'PRODUCTION') page.selectService(service.id);
      page.selectedPronunciations.set({ 'pronunciation-id': undefined });
      page.submit();

      const http = TestBed.inject(HttpTestingController);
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
});
