import { CurrencyPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import {
  LucideChartLine,
  LucideCoins,
  LucideDollarSign,
  LucideDynamicIcon,
  LucideGlobe,
  type LucideIconInput,
  LucidePackage,
  LucidePlus,
  LucideTag,
  LucideUsers,
} from '@lucide/angular';
import { StockManagementView } from '../../../../core/models/reseller-credit.model';
import { AppStateService } from '../../../../core/services/app-state';
import {
  UiMetric,
  UiMetricStripComponent,
} from '../../../../shared/ui/metric-strip/ui-metric-strip';
import { UiPageHeaderComponent } from '../../../../shared/ui/page-header/ui-page-header';
import { ResellerCreditService } from '../../../reseller-credits/services/reseller-credit';

/**
 * Painel da revenda. Os números são os mesmos da página Estoque
 * (GET /reseller/stock/management); sem resposta, a faixa de números não aparece.
 */
@Component({
  selector: 'app-reseller-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideDynamicIcon, RouterLink, UiMetricStripComponent, UiPageHeaderComponent],
  providers: [CurrencyPipe],
  template: `
    <div class="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
      <ui-page-header
        [eyebrow]="isManager() ? 'Painel do gerente de revenda' : 'Painel da revenda'"
        [title]="'Olá, ' + appState.userName()"
      >
        <a uiPageActions routerLink="/admin/orders/new" class="btn-primary">
          <svg [lucideIcon]="icons.plus" class="size-4" aria-hidden="true"></svg>
          Novo pedido
        </a>
      </ui-page-header>

      @if (metrics(); as list) {
        <section aria-labelledby="stock-title" class="space-y-3">
          <div class="flex items-baseline justify-between gap-3">
            <h2 id="stock-title" class="eyebrow">Créditos da revenda</h2>
            <a routerLink="/admin/reseller-credits/stock" class="text-link text-sm">Ver estoque</a>
          </div>
          <ui-metric-strip [metrics]="list" [attr.aria-busy]="!stock() || null" />
        </section>
      }

      <nav aria-labelledby="shortcuts-title">
        <h2 id="shortcuts-title" class="eyebrow mb-3">Acesso rápido</h2>
        <ul class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          @for (link of shortcuts(); track link.route) {
            <li>
              <a [routerLink]="link.route" class="shortcut">
                <span class="shortcut__icon" aria-hidden="true">
                  <svg [lucideIcon]="link.icon" class="size-5"></svg>
                </span>
                <span class="min-w-0">
                  <span class="block text-sm font-medium text-foreground">{{ link.label }}</span>
                  <span class="block truncate text-xs text-muted">{{ link.hint }}</span>
                </span>
              </a>
            </li>
          }
        </ul>
      </nav>
    </div>
  `,
  styles: `
    .shortcut {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.875rem 1rem;
      border-radius: var(--ui-radius-lg);
      background: var(--ui-surface);
      box-shadow: inset 0 0 0 1px var(--ui-border);
      transition: box-shadow var(--ui-dur-hover) ease;
    }

    .shortcut__icon {
      display: grid;
      width: 2.25rem;
      height: 2.25rem;
      flex-shrink: 0;
      place-items: center;
      border-radius: var(--ui-radius-md);
      background: var(--ui-brand-subtle);
      color: var(--ui-primary);
    }

    @media (hover: hover) and (pointer: fine) {
      .shortcut:hover {
        box-shadow: inset 0 0 0 1px var(--ui-border-strong);
      }
    }
  `,
})
export class ResellerDashboardComponent implements OnInit {
  protected readonly appState = inject(AppStateService);
  private readonly credits = inject(ResellerCreditService);
  private readonly currency = inject(CurrencyPipe);
  private readonly destroyRef = inject(DestroyRef);

  /** null enquanto carrega; undefined quando falhou. */
  protected readonly stock = signal<StockManagementView['summary'] | null | undefined>(null);
  protected readonly isManager = computed(() => this.appState.userRole() === 'RESELLER_MANAGER');
  protected readonly icons = { plus: LucidePlus };

  protected readonly metrics = computed((): UiMetric[] | null => {
    const s = this.stock();
    if (s === undefined) return null;
    const n = (value: number | undefined) => (s ? (value ?? 0).toLocaleString('pt-BR') : null);
    return [
      {
        label: 'Disponível para venda',
        value: n(s?.totalAvailable),
        hint: 'créditos livres',
        tone: 'success',
      },
      { label: 'Estoque físico', value: n(s?.totalStock), hint: 'em todos os lotes' },
      { label: 'Reservado', value: n(s?.reservedCredits), hint: 'aguardando pagamento' },
      {
        label: 'Margem acumulada',
        value: s ? this.currency.transform(s.marginCents / 100, 'BRL') : null,
        hint: s ? `Receita ${this.currency.transform(s.revenueCents / 100, 'BRL')}` : undefined,
      },
    ];
  });

  protected readonly shortcuts = computed(() => {
    const links: { route: string; icon: LucideIconInput; label: string; hint: string }[] = [
      {
        route: '/admin/users',
        icon: LucideUsers,
        label: 'Usuários',
        hint: 'Clientes e profissionais',
      },
      {
        route: '/admin/reseller-credits/purchases',
        icon: LucideCoins,
        label: 'Comprar créditos',
        hint: 'Abastecer o estoque',
      },
      {
        route: '/admin/reseller-credits/stock',
        icon: LucidePackage,
        label: 'Estoque',
        hint: 'Lotes e movimentações',
      },
      {
        route: '/admin/reseller-credits/sales',
        icon: LucideDollarSign,
        label: 'Vendas',
        hint: 'Créditos vendidos aos clientes',
      },
      {
        route: '/admin/reseller-credits/pricing',
        icon: LucideTag,
        label: 'Preços e pacotes',
        hint: 'O que seus clientes pagam',
      },
      {
        route: '/admin/custom-domains',
        icon: LucideGlobe,
        label: 'Domínios',
        hint: 'Endereço da sua plataforma',
      },
    ];
    if (this.isManager()) {
      links.push({
        route: '/admin/reports',
        icon: LucideChartLine,
        label: 'Relatórios',
        hint: 'Desempenho da revenda',
      });
    }
    return links;
  });

  ngOnInit(): void {
    this.credits
      .getStockManagement({ page: 1, limit: 1 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (view) => this.stock.set(view.summary),
        error: () => this.stock.set(undefined),
      });
  }
}
