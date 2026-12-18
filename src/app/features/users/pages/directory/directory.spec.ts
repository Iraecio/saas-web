import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { UserRole } from '../../../../core/models/user.model';
import { ApiService } from '../../../../core/services/api';
import { AppStateService } from '../../../../core/services/app-state';
import { AccessPolicyService } from '../../../../core/services/access-policy';
import { PROFESSIONALS_ROUTES } from '../../../professionals/professionals.routes';
import { WALLET_ADMIN_ROUTES } from '../../../wallet-admin/wallet-admin.routes';
import { FINANCE_ROUTES } from '../../../finance/finance.routes';
import { USERS_ROUTES } from '../../users.routes';
import { DirectoryPage } from './directory';
import { MemberPage } from './member';

@Component({ template: 'Dashboard' })
class Dashboard {}

describe('Central de usuários', () => {
  const user = {
    id: 'voice',
    profileId: 'profile',
    role: 'VOICE_ACTOR',
    isActive: true,
    scope: 'PARTICULAR',
    name: 'Ana',
    email: 'ana@example.test',
    activeOrders: 3,
  };
  function setup(role: UserRole) {
    const api = {
      get: vi.fn((path: string) => {
        if (path === '/user-directory')
          return of({
            items: [user],
            total: 1,
            page: 1,
            totalPages: 1,
            blocked: 0,
            voices: 1,
            producers: 0,
            global: 0,
          });
        if (path === '/user-directory/voice') return of({ user });
        if (path.endsWith('/negotiation-policy')) return of({ enabled: null });
        if (path === '/professionals/catalog-visibility') return of({ hiddenProfessionalIds: [] });
        if (path === '/professionals/voice-actors') return of({ items: [], total: 0 });
        return of([]);
      }),
      patch: vi.fn(() => of({})),
      listUsers: vi.fn(() => of({})),
    };
    TestBed.configureTestingModule({
      imports: [DirectoryPage, MemberPage],
      providers: [
        provideRouter([
          { path: 'admin/users', children: USERS_ROUTES },
          { path: 'admin/wallet-admin', children: WALLET_ADMIN_ROUTES },
          { path: 'admin/finance', children: FINANCE_ROUTES },
          { path: 'admin/professionals', children: PROFESSIONALS_ROUTES },
          { path: 'admin/dashboard', component: Dashboard },
        ]),
        { provide: ApiService, useValue: api },
        { provide: AccessPolicyService, useValue: { blockedByPolicy: () => false } },
      ],
    });
    TestBed.inject(AppStateService).setUser({ id: 'actor', role, email: 'actor@example.test' });
    return { api, router: TestBed.inject(Router) };
  }

  it('redireciona os links antigos e usa o id da conta no detalhe', async () => {
    const { api, router } = setup('SUPER_ADMIN');
    const harness = await RouterTestingHarness.create('/admin/professionals');
    expect(router.url).toBe('/admin/users?tab=professionals');
    expect(api.get).toHaveBeenCalledWith('/user-directory', { group: 'professionals' });
    expect(harness.routeNativeElement?.querySelector('li a')?.getAttribute('href')).toBe(
      '/admin/users/voice?tab=professionals',
    );
    await harness.navigateByUrl('/admin/professionals/voice?section=services');
    expect(api.get).toHaveBeenCalledWith('/professionals/voice/services');
    expect(api.get).toHaveBeenCalledWith('/professionals/voice/negotiation-policy');
    expect(harness.routeNativeElement?.textContent).toContain('Carteira');
  });

  it('envia filtros e página ao servidor e não confia em um escopo fornecido na URL', async () => {
    const { api } = setup('RESELLER');
    const harness = await RouterTestingHarness.create(
      '/admin/users?search=Ana&role=VOICE_ACTOR&page=2&resellerId=other',
    );
    expect(api.get).toHaveBeenCalledWith('/user-directory', {
      search: 'Ana',
      role: 'VOICE_ACTOR',
      page: '2',
      group: undefined,
    });
    expect(
      Array.from(harness.routeNativeElement!.querySelectorAll('nav a')).map((a) =>
        a.textContent?.trim(),
      ),
    ).toEqual(['Minha rede', 'Catálogo profissional']);
    expect(harness.routeNativeElement?.textContent).toContain('Cadastrar profissional');
    expect(harness.routeNativeElement?.textContent).not.toContain('Créditos');
    await harness.navigateByUrl('/admin/users/voice');
    expect(harness.routeNativeElement?.textContent).toContain('Salvar nome');
    expect(harness.routeNativeElement?.textContent).toContain('Permissões');
    expect(harness.routeNativeElement?.textContent).not.toContain('Inspecionar');
  });

  it('mantém a publicação da rede, mas não concede edição da conta ou permissões ao gerente', async () => {
    const { api, router } = setup('RESELLER_MANAGER');
    const harness = await RouterTestingHarness.create('/admin/professionals/network');
    expect(router.url).toBe('/admin/users?tab=catalog');
    expect(api.get).not.toHaveBeenCalledWith('/user-directory', expect.anything());
    await harness.navigateByUrl('/admin/users/voice?section=services');
    expect(harness.routeNativeElement?.textContent).toContain('Ocultar dos clientes');
    expect(harness.routeNativeElement?.textContent).not.toContain('Permissões');
    expect(harness.routeNativeElement?.textContent).not.toContain('Carteira');
    await harness.navigateByUrl('/admin/users/voice/edit');
    expect(router.url).toBe('/admin/dashboard');
  });

  it('preserva os filtros ao migrar o detalhe da carteira para o usuário', async () => {
    const { router } = setup('SUPER_ADMIN');
    const harness = await RouterTestingHarness.create(
      '/admin/wallet-admin/wallets/voice?section=credits&search=Ana&page=2',
    );
    expect(router.url.split('?')[0]).toBe('/admin/users/voice');
    expect(router.parseUrl(router.url).queryParams).toMatchObject({
      section: 'wallet',
      walletSection: 'credits',
      tab: 'wallets',
      search: 'Ana',
      page: '2',
    });
    const back = harness.routeNativeElement?.querySelector('.back-link')?.getAttribute('href');
    expect(router.parseUrl(back!).queryParams).toEqual({
      search: 'Ana',
      page: '2',
      tab: 'wallets',
    });
  });

  it('mostra a exceção de renegociação nas permissões do profissional', async () => {
    const { api } = setup('SUPER_ADMIN');
    const harness = await RouterTestingHarness.create('/admin/users/voice?section=permissions');
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Renegociação de repasses');
    expect(api.get).toHaveBeenCalledWith('/professionals/voice/negotiation-policy');
    expect(api.get).not.toHaveBeenCalledWith('/professionals/voice/services');
  });
  it('separa suporte da revenda das configurações da plataforma', async () => {
    const { api } = setup('RESELLER');
    const harness = await RouterTestingHarness.create('/admin/users/voice');
    expect(harness.routeNativeElement?.textContent).toContain('Enviar link de recuperação');
    expect(harness.routeNativeElement?.textContent).toContain('Bloquear na rede');
    await harness.navigateByUrl('/admin/users/voice?section=permissions');
    expect(api.get).not.toHaveBeenCalledWith('/professionals/voice/negotiation-policy');
  });

  it('não permite que a revenda ative a carteira pela URL', async () => {
    const { api } = setup('RESELLER');
    const harness = await RouterTestingHarness.create(
      '/admin/users/voice?section=wallet&issue=true',
    );
    expect(harness.routeNativeElement?.textContent).not.toContain('Carteira');
    expect(api.get).not.toHaveBeenCalledWith('/wallet/admin/wallets/voice');
  });

  it('não concede operações globais de crédito ao administrador comum', async () => {
    const { router } = setup('ADMIN');
    await RouterTestingHarness.create('/admin/finance/credits');
    expect(router.url).toBe('/admin/dashboard');
  });

  it('não abre o diretório para clientes', async () => {
    const { api, router } = setup('CLIENT');
    await RouterTestingHarness.create('/admin/users');
    expect(router.url).toBe('/admin/dashboard');
    expect(api.get).not.toHaveBeenCalled();
  });

  describe('pedido em nome do cliente', () => {
    const client = { ...user, role: 'CLIENT', scope: null, profileId: null, resellerId: 'rede' };
    async function link(role: UserRole, change = {}) {
      const { api } = setup(role);
      const get = api.get.getMockImplementation()!;
      api.get.mockImplementation(((path: string) =>
        path === '/user-directory/voice'
          ? of({ user: { ...client, ...change }, orders: [], audit: [] })
          : get(path)) as never);
      const harness = await RouterTestingHarness.create('/admin/users/voice');
      return harness.routeNativeElement?.querySelector('a[href="/admin/users/voice/new-order"]');
    }

    it.each<UserRole>(['RESELLER', 'RESELLER_MANAGER', 'SUPER_ADMIN'])(
      '%s vê o botão',
      async (role) => {
        expect((await link(role))?.textContent).toContain('Fazer pedido');
      },
    );

    it.each([
      ['cliente bloqueado', 'RESELLER', { isActive: false }],
      ['cliente bloqueado na rede', 'SUPER_ADMIN', { networkBlocked: true }],
      ['cliente sem revenda', 'SUPER_ADMIN', { resellerId: null }],
      ['profissional', 'RESELLER', { role: 'VOICE_ACTOR' }],
    ] as const)('não aparece para %s', async (_, role, change) => {
      expect(await link(role, change)).toBeNull();
    });

    it('ADMIN pede pela lista, só para cliente ativo e com revenda', async () => {
      const { api, router } = setup('ADMIN');
      const data = [
        { ...client, id: 'ok' },
        { ...client, id: 'inativo', isActive: false },
        { ...client, id: 'sem-rede', resellerId: null },
        { ...client, id: 'voz', role: 'VOICE_ACTOR' },
      ];
      api.listUsers.mockReturnValue(of({ data, meta: { total: 4, totalPages: 1 } }));
      const harness = await RouterTestingHarness.create('/admin/users');
      const links = [...harness.routeNativeElement!.querySelectorAll('a[href$="/new-order"]')];
      // Um link na tabela e outro no cartão do celular.
      expect(links.map((item) => item.getAttribute('href'))).toEqual([
        '/admin/users/ok/new-order',
        '/admin/users/ok/new-order',
      ]);
      expect(router.url).toBe('/admin/users');
    });

    it.each<UserRole>(['RESELLER_MANAGER', 'ADMIN'])('a rota aceita %s', (role) => {
      setup(role);
      const route = USERS_ROUTES.find((item) => item.path === ':id/new-order')!;
      const guard = route.canActivate![0] as () => unknown;
      expect(TestBed.runInInjectionContext(() => guard())).toBe(true);
    });

    it.each<UserRole>(['CLIENT', 'VOICE_ACTOR', 'PRODUCER'])('a rota recusa %s', async (role) => {
      const { router } = setup(role);
      await RouterTestingHarness.create('/admin/users/voice/new-order');
      expect(router.url).toBe('/admin/dashboard');
    });
  });
});
