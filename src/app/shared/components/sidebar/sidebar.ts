import {
  type LucideIconInput,
  LucideDynamicIcon,
  LucideLayoutDashboard,
  LucideUsers,
  LucideMic,
  LucideBriefcase,
  LucideWallet,
  LucideUserPlus,
  LucidePackage,
  LucideList,
  LucideBanknote,
  LucideCoins,
  LucideChartLine,
  LucideFolder,
  LucideTag,
  LucideDollarSign,
  LucideSlidersHorizontal,
  LucideCreditCard,
  LucidePlus,
  LucideClipboardList,
} from '@lucide/angular';
import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { BrandMarkComponent } from '../brand-mark/brand-mark';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AppStateService } from '../../../core/services/app-state';
import { UserRole } from '../../../core/models/user.model';
import { ImpersonationService } from '../../../core/services/impersonation';

interface MenuItem {
  icon: LucideIconInput;
  label: string;
  route: string;
  badge?: number;
}

const MENU_BY_ROLE: Record<UserRole, MenuItem[]> = {
  SUPER_ADMIN: [
    { icon: LucideLayoutDashboard, label: 'Dashboard', route: '/admin/dashboard' },
    { icon: LucideUsers, label: 'Usuários', route: '/admin/users' },
    { icon: LucideMic, label: 'Profissionais', route: '/admin/professionals' },
    { icon: LucideBriefcase, label: 'Revendedores', route: '/admin/resellers' },
    { icon: LucideWallet, label: 'Carteiras', route: '/admin/wallet-admin' },
    { icon: LucideUserPlus, label: 'Solicitações de Papel', route: '/admin/role-requests' },
    { icon: LucidePackage, label: 'Gestão de Pedidos', route: '/admin/orders/manage' },
    { icon: LucideList, label: 'Catálogo', route: '/admin/services' },
    { icon: LucideBanknote, label: 'Saques', route: '/admin/withdrawals/admin' },
    {
      icon: LucideCoins,
      label: 'Compras de Créditos',
      route: '/admin/reseller-credits/admin-purchases',
    },
    { icon: LucideChartLine, label: 'Relatórios', route: '/admin/reports' },
    { icon: LucideFolder, label: 'Armazenamento', route: '/admin/storage' },
  ],
  ADMIN: [
    { icon: LucideLayoutDashboard, label: 'Dashboard', route: '/admin/dashboard' },
    { icon: LucideUsers, label: 'Usuários', route: '/admin/users' },
    { icon: LucideUserPlus, label: 'Solicitações de Papel', route: '/admin/role-requests' },
    { icon: LucidePackage, label: 'Pedidos', route: '/admin/orders' },
    { icon: LucideList, label: 'Catálogo', route: '/admin/services' },
    { icon: LucideMic, label: 'Profissionais', route: '/admin/professionals' },
    { icon: LucideBanknote, label: 'Saques', route: '/admin/withdrawals/admin' },
    {
      icon: LucideCoins,
      label: 'Compras de Créditos',
      route: '/admin/reseller-credits/admin-purchases',
    },
    { icon: LucideBriefcase, label: 'Revendedores', route: '/admin/resellers' },
    { icon: LucideChartLine, label: 'Relatórios', route: '/admin/reports' },
  ],
  RESELLER: [
    { icon: LucideLayoutDashboard, label: 'Dashboard', route: '/admin/dashboard' },
    { icon: LucidePackage, label: 'Pedidos', route: '/admin/orders' },
    { icon: LucideList, label: 'Catálogo', route: '/admin/services' },
    { icon: LucideMic, label: 'Profissionais', route: '/admin/professionals/network' },
    { icon: LucideCoins, label: 'Comprar Créditos', route: '/admin/reseller-credits/purchases' },
    { icon: LucidePackage, label: 'Estoque', route: '/admin/reseller-credits/stock' },
    { icon: LucideDollarSign, label: 'Vendas', route: '/admin/reseller-credits/sales' },
    { icon: LucideTag, label: 'Preços e pacotes', route: '/admin/reseller-credits/pricing' },
  ],
  RESELLER_MANAGER: [
    { icon: LucideLayoutDashboard, label: 'Dashboard', route: '/admin/dashboard' },
    { icon: LucidePackage, label: 'Pedidos', route: '/admin/orders' },
    { icon: LucideList, label: 'Catálogo', route: '/admin/services' },
    { icon: LucideMic, label: 'Profissionais', route: '/admin/professionals/network' },
    { icon: LucideCoins, label: 'Comprar Créditos', route: '/admin/reseller-credits/purchases' },
    { icon: LucidePackage, label: 'Estoque', route: '/admin/reseller-credits/stock' },
    { icon: LucideDollarSign, label: 'Vendas', route: '/admin/reseller-credits/sales' },
    { icon: LucideTag, label: 'Preços e pacotes', route: '/admin/reseller-credits/pricing' },
    { icon: LucideChartLine, label: 'Relatórios', route: '/admin/reports' },
  ],
  VOICE_ACTOR: [
    { icon: LucideLayoutDashboard, label: 'Dashboard', route: '/admin/dashboard' },
    { icon: LucidePackage, label: 'Meus Pedidos', route: '/admin/orders' },
    {
      icon: LucideSlidersHorizontal,
      label: 'Meus Serviços',
      route: '/admin/professionals/my-services',
    },
    { icon: LucideBanknote, label: 'Meus Saques', route: '/admin/withdrawals' },
    { icon: LucideCreditCard, label: 'Minha Carteira', route: '/admin/wallet' },
  ],
  PRODUCER: [
    { icon: LucideLayoutDashboard, label: 'Dashboard', route: '/admin/dashboard' },
    { icon: LucidePackage, label: 'Meus Pedidos', route: '/admin/orders' },
    {
      icon: LucideSlidersHorizontal,
      label: 'Meus Serviços',
      route: '/admin/professionals/my-services',
    },
    { icon: LucideBanknote, label: 'Meus Saques', route: '/admin/withdrawals' },
    { icon: LucideCreditCard, label: 'Minha Carteira', route: '/admin/wallet' },
  ],
  CLIENT: [
    { icon: LucideLayoutDashboard, label: 'Dashboard', route: '/admin/dashboard' },
    { icon: LucidePlus, label: 'Novo Pedido', route: '/admin/orders/new' },
    { icon: LucidePackage, label: 'Meus Pedidos', route: '/admin/orders' },
    { icon: LucideMic, label: 'Profissionais', route: '/admin/professionals' },
    { icon: LucideCreditCard, label: 'Minha Carteira', route: '/admin/wallet' },
  ],
};

const APPLICANT_MENU: MenuItem[] = [
  {
    icon: LucideUserPlus,
    label: 'Solicitar papel profissional',
    route: '/admin/role-requests/new',
  },
  { icon: LucideClipboardList, label: 'Minhas solicitações', route: '/admin/role-requests/my' },
];

@Component({
  selector: 'app-sidebar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideDynamicIcon, RouterLink, RouterLinkActive, BrandMarkComponent],
  template: `
    <aside
      class="relative z-30 flex h-dvh max-w-full shrink-0 flex-col border-r border-border bg-surface text-foreground shadow-[var(--ui-shadow-sm)] transition-[width] duration-300"
      [class]="widthClasses()"
    >
      <div class="flex h-[var(--ui-header-height)] shrink-0 items-center bg-brand-navy px-5">
        <app-brand-mark [compact]="!open()" />
      </div>

      <nav
        class="min-h-0 flex-1 space-y-1 overflow-y-auto px-4 py-5"
        aria-label="Navegação principal"
      >
        @for (item of menuItems(); track item.route) {
          <a
            [routerLink]="item.route"
            [attr.aria-label]="item.label"
            (click)="navigate.emit()"
            routerLinkActive="sidebar-item-active"
            [routerLinkActiveOptions]="{ exact: true }"
            class="sidebar-item min-h-11"
          >
            <svg [lucideIcon]="item.icon" class="size-5 shrink-0" aria-hidden="true"></svg>
            @if (open()) {
              <span class="truncate text-sm">{{ item.label }}</span>
              @if (item.badge) {
                <span
                  class="ml-auto rounded-sm bg-danger px-1.5 py-0.5 text-[10px] font-semibold text-white"
                >
                  {{ item.badge }}
                </span>
              }
            }
          </a>
        }
      </nav>

      <div class="border-t border-border p-4">
        @if (open()) {
          <div class="flex items-center gap-2">
            <div
              class="flex size-9 items-center justify-center rounded-lg bg-brand/10 text-xs font-semibold text-brand"
            >
              {{ appState.userName()[0]?.toUpperCase() }}
            </div>
            <div class="min-w-0">
              <p class="truncate text-xs font-medium text-foreground">
                {{ appState.userName() }}
              </p>
              @if (roleLabel(); as label) {
                <p class="text-[11px] text-muted">{{ label }}</p>
              }
            </div>
          </div>
        } @else {
          <div class="flex justify-center">
            <div
              class="flex size-9 items-center justify-center rounded-lg bg-brand/10 text-xs font-semibold text-brand"
            >
              {{ appState.userName()[0]?.toUpperCase() }}
            </div>
          </div>
        }
        <p class="mt-2 text-[10px] text-muted/70">{{ open() ? 'v0.1.0' : '' }}</p>
      </div>
    </aside>
  `,
})
export class SidebarComponent {
  readonly navigate = output<void>();
  readonly open = input(true);
  protected readonly appState = inject(AppStateService);
  protected readonly inspection = inject(ImpersonationService);

  readonly widthClasses = computed(() =>
    this.open() ? 'w-[var(--ui-sidebar-width)]' : 'w-[var(--ui-sidebar-compact-width)]',
  );

  readonly menuItems = computed((): MenuItem[] => {
    const user = this.appState.user();
    if (!user?.role) return [];
    const role = this.inspection.effectiveRole() ?? user.role;
    if (this.appState.isProfessionalApplicant()) return APPLICANT_MENU;
    return MENU_BY_ROLE[role] ?? [];
  });

  readonly roleLabel = computed((): string => {
    if (this.appState.isProfessionalApplicant()) return 'Candidato a profissional';
    const labels: Record<UserRole, string> = {
      SUPER_ADMIN: 'Super Admin',
      ADMIN: 'Administrador',
      RESELLER: 'Revendedor',
      RESELLER_MANAGER: 'Ger. Revendedor',
      VOICE_ACTOR: 'Locutor',
      PRODUCER: 'Produtor',
      CLIENT: 'Cliente',
    };
    const role = this.inspection.effectiveRole() ?? this.appState.userRole();
    return role && role !== 'CLIENT' ? labels[role] : '';
  });
}
