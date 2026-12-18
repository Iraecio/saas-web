import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { ProfessionalDashboardComponent } from '../../features/dashboard/components/professional-dashboard/professional-dashboard';
import { AccessPolicyService } from '../services/access-policy';
import { AppStateService } from '../services/app-state';
import { AuthService } from '../services/auth';
import { ImpersonationService } from '../services/impersonation';
import { authInterceptor } from './auth.interceptor';
import { impersonationInterceptor } from './impersonation.interceptor';

describe('Inspeção do painel profissional', () => {
  const api = environment.apiUrl;
  const header = 'X-Impersonation-Token';
  const admin = { id: 'admin', role: 'SUPER_ADMIN' as const, email: 'admin@example.test' };
  const target = {
    id: 'voice',
    name: 'Bruno Costa',
    email: 'bruno@example.test',
    role: 'VOICE_ACTOR',
    resellerId: 'network',
  };
  let http: HttpTestingController;
  let state: AppStateService;
  let auth: AuthService;
  let inspection: ImpersonationService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor, impersonationInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    state = TestBed.inject(AppStateService);
    auth = TestBed.inject(AuthService);
    inspection = TestBed.inject(ImpersonationService);
    auth.applyTokens({ accessToken: 'administrator' });
    state.setUser(admin);
    inspection.start(target.id, 'Suporte').subscribe();
    http.expectOne(api + '/admin/impersonation-sessions').flush({
      id: 'session',
      target,
      inspectionToken: 'inspection',
      expiresAt: new Date(Date.now() + 60000).toISOString(),
    });
  });

  afterEach(() => {
    auth.clearSession();
    http.verify();
  });

  it('carrega pedidos, carteira e pendências na perspectiva do profissional', () => {
    const fixture = TestBed.createComponent(ProfessionalDashboardComponent);
    fixture.componentRef.setInput('roleTitle', 'Locutor');
    fixture.componentRef.setInput('profileRoute', '/admin/profile');
    fixture.detectChanges();
    const access = TestBed.inject(AccessPolicyService);
    TestBed.tick();
    access.refresh.next();
    const requests = http.match((req) => req.method === 'GET');
    expect(requests.filter((r) => r.request.url === api + '/orders')).toHaveLength(4);
    expect(requests).toHaveLength(6);
    for (const { request } of requests) {
      expect(request.headers.get('Authorization')).toBe('Bearer administrator');
      expect(request.headers.get(header)).toBe('inspection');
    }
    for (const req of requests) {
      if (req.request.url === api + '/access-policy/me') {
        req.flush({ pending: ['EMAIL'], actions: [] });
      } else if (req.request.url === api + '/wallet') {
        req.flush({ availableCredits: 123 });
      } else {
        req.flush({ items: [], total: 0 });
      }
    }
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Olá, Bruno Costa');
    expect(fixture.nativeElement.textContent).toContain('123 créditos disponíveis');
    expect(state.user()).toEqual(target);
    expect(state.isAdmin()).toBe(false);
    expect(access.pending()).toEqual(['EMAIL']);
  });

  it('renova a autenticação sem substituir a conta ao voltar ao superadmin', () => {
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    auth.refresh().subscribe();
    const refresh = http.expectOne(api + '/auth/refresh');
    expect(refresh.request.headers.has(header)).toBe(false);
    refresh.flush({ accessToken: 'renewed' });
    auth.fetchProfile().subscribe();
    const profile = http.expectOne(api + '/users/me');
    expect(profile.request.headers.has(header)).toBe(false);
    profile.flush(admin);
    expect(state.user()).toEqual(target);
    inspection.stop();
    http.expectOne(api + '/admin/impersonation-sessions/session').flush(null);
    expect(state.user()).toEqual(admin);
    expect(inspection.token()).toBeNull();
  });

  it('bloqueia gravações e não envia o token de inspeção a outros domínios', async () => {
    const client = TestBed.inject(HttpClient);
    await expect(firstValueFrom(client.post(api + '/orders', {}))).rejects.toThrow(
      'somente em leitura',
    );
    http.expectNone(api + '/orders');
    client.get('https://cdn.example.test/file').subscribe();
    const external = http.expectOne('https://cdn.example.test/file');
    expect(external.request.headers.has(header)).toBe(false);
    expect(external.request.headers.has('Authorization')).toBe(false);
    external.flush({});
  });
});
