import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AppStateService } from '../../../../core/services/app-state';

@Component({
  selector: 'app-settings-general',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="flex flex-col">
      <div class="px-6 pt-6 pb-0">
        <h1 class="text-3xl font-bold text-neutral-900 dark:text-white">Configurações</h1>
        <p class="mt-1 text-sm text-neutral-500">Preferências e informações da sua conta.</p>

        <nav
          class="mt-6 flex flex-wrap gap-1 [&>a]:inline-flex [&>a]:min-h-11 [&>a]:items-center [&>a]:whitespace-nowrap [&>a]:px-2 [&>a]:py-2 border-b border-neutral-200 dark:border-neutral-700"
          aria-label="Seções das configurações"
        >
          <a
            routerLink="geral"
            routerLinkActive="border-b-2 border-neutral-900 dark:border-white text-neutral-900 dark:text-white font-semibold"
            class="px-4 pb-3 text-sm text-neutral-500 transition-colors hover:text-neutral-700 dark:hover:text-neutral-300"
          >
            Geral
          </a>
          <a
            routerLink="perfil"
            routerLinkActive="border-b-2 border-neutral-900 dark:border-white text-neutral-900 dark:text-white font-semibold"
            class="px-4 pb-3 text-sm text-neutral-500 transition-colors hover:text-neutral-700 dark:hover:text-neutral-300"
          >
            Meu Perfil
          </a>
          <a
            routerLink="seguranca"
            routerLinkActive="border-b-2 border-brand font-semibold"
            class="shrink-0 px-4 pb-3 text-sm text-muted hover:text-brand"
          >
            Segurança
          </a>
          @if (appState.userRole() === 'CLIENT') {
            <a
              routerLink="pronuncias"
              routerLinkActive="border-b-2 border-neutral-900 dark:border-white text-neutral-900 dark:text-white font-semibold"
              class="shrink-0 px-4 pb-3 text-sm text-neutral-500 transition-colors hover:text-neutral-700 dark:hover:text-neutral-300"
            >
              Pronúncias
            </a>
          }
          @if (
            appState.userRole() === 'SUPER_ADMIN' ||
            appState.userRole() === 'RESELLER' ||
            appState.userRole() === 'RESELLER_MANAGER'
          ) {
            <a
              routerLink="pagamento"
              routerLinkActive="border-b-2 border-neutral-900 dark:border-white text-neutral-900 dark:text-white font-semibold"
              class="px-4 pb-3 text-sm text-neutral-500 transition-colors hover:text-neutral-700 dark:hover:text-neutral-300"
            >
              Pagamentos
            </a>
          }
          @if (appState.userRole() === 'SUPER_ADMIN' || appState.userRole() === 'RESELLER') {
            <a
              routerLink="permissoes"
              routerLinkActive="border-b-2 border-brand font-semibold"
              class="shrink-0 px-4 pb-3 text-sm text-muted hover:text-brand"
            >
              Permissões
            </a>
          }
          @if (appState.userRole() === 'SUPER_ADMIN') {
            <a routerLink="cadastro" routerLinkActive="border-b-2 border-brand font-semibold"
              class="shrink-0 px-4 pb-3 text-sm text-muted hover:text-brand">Revenda padrão</a>
            <a
              routerLink="valor-creditos"
              routerLinkActive="border-b-2 border-neutral-900 dark:border-white text-neutral-900 dark:text-white font-semibold"
              class="shrink-0 px-4 pb-3 text-sm text-neutral-500 transition-colors hover:text-neutral-700 dark:hover:text-neutral-300"
            >
              Valor dos créditos
            </a>
            <a
              routerLink="renegociacao"
              routerLinkActive="border-b-2 border-neutral-900 dark:border-white text-neutral-900 dark:text-white font-semibold"
              class="shrink-0 px-4 pb-3 text-sm text-neutral-500 transition-colors hover:text-neutral-700 dark:hover:text-neutral-300"
            >
              Renegociação
            </a>
          }
        </nav>
      </div>

      <router-outlet />
    </div>
  `,
})
export class SettingsGeneralComponent {
  protected readonly appState = inject(AppStateService);
}
