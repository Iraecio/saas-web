import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import {
  LucideArrowRight,
  LucideBanknote,
  LucideCircleCheck,
  LucideDynamicIcon,
  LucideInbox,
  LucideSlidersHorizontal,
  LucideUserRound,
  LucideWallet,
} from '@lucide/angular';
import { catchError, forkJoin, map, of } from 'rxjs';
import { Order, OrderStatus } from '../../../../core/models/order.model';
import { AppStateService } from '../../../../core/services/app-state';
import {
  UiMetric,
  UiMetricStripComponent,
} from '../../../../shared/ui/metric-strip/ui-metric-strip';
import { UiPageHeaderComponent } from '../../../../shared/ui/page-header/ui-page-header';
import { UiStateComponent } from '../../../../shared/ui/state/ui-state';
import { OrderService } from '../../../orders/services/order';
import { WalletService } from '../../../wallet/services/wallet';

interface Overview {
  pending: number;
  inProgress: number;
  review: number;
  completed: number;
  queue: Order[];
  deliveries: Order[];
}

/**
 * Painel de locutor e produtor. Tudo vem da API: pedidos atribuídos ao profissional
 * (GET /orders filtrado por status) e a carteira. Se uma consulta falha, o bloco some
 * em vez de mostrar número inventado.
 */
@Component({
  selector: 'app-professional-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    LucideDynamicIcon,
    RouterLink,
    UiMetricStripComponent,
    UiPageHeaderComponent,
    UiStateComponent,
  ],
  template: `
    <div class="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
      <ui-page-header
        [eyebrow]="'Painel do ' + roleTitle()"
        [title]="'Olá, ' + appState.userName()"
      />

      @if (failed()) {
        <ui-state
          kind="error"
          title="Não foi possível carregar seus pedidos"
          description="Tente novamente em instantes."
        >
          <button type="button" class="btn-secondary" (click)="load()">Tentar novamente</button>
        </ui-state>
      } @else {
        <ui-metric-strip [metrics]="metrics()" [attr.aria-busy]="!overview() || null" />

        <div class="grid gap-6 lg:grid-cols-3">
          <section class="card p-0 lg:col-span-2" aria-labelledby="queue-title">
            <header
              class="flex items-center justify-between gap-3 border-b border-border px-5 py-4"
            >
              <h2 id="queue-title" class="text-base">Aguardando seu aceite</h2>
              <a routerLink="/admin/orders" class="text-link text-sm">Ver todos</a>
            </header>
            @if (overview(); as data) {
              @if (data.queue.length) {
                <ul class="divide-y divide-border">
                  @for (order of data.queue; track order.id) {
                    <li>
                      <a [routerLink]="['/admin/orders', order.id]" class="order-row">
                        <div class="min-w-0">
                          <p class="font-medium text-foreground">Pedido {{ shortId(order.id) }}</p>
                          <p class="text-xs text-muted">
                            {{ itemSummary(order) }} · criado em
                            {{ order.createdAt | date: 'dd/MM, HH:mm' }}
                          </p>
                        </div>
                        @if (deadline(order); as due) {
                          <span class="shrink-0 text-xs text-muted">
                            Prazo {{ due | date: 'dd/MM, HH:mm' }}
                          </span>
                        }
                        <svg
                          [lucideIcon]="icons.arrow"
                          class="size-4 shrink-0 text-muted"
                          aria-hidden="true"
                        ></svg>
                      </a>
                    </li>
                  }
                </ul>
              } @else {
                <ui-state
                  kind="empty"
                  [icon]="icons.done"
                  title="Fila em dia"
                  description="Nenhum pedido aguardando seu aceite."
                />
              }
            } @else {
              <ui-state kind="loading" title="Carregando pedidos" />
            }
          </section>

          <section class="card p-0" aria-labelledby="deliveries-title">
            <header class="border-b border-border px-5 py-4">
              <h2 id="deliveries-title" class="text-base">Entregas recentes</h2>
            </header>
            @if (overview(); as data) {
              @if (data.deliveries.length) {
                <ul class="divide-y divide-border">
                  @for (order of data.deliveries; track order.id) {
                    <li>
                      <a [routerLink]="['/admin/orders', order.id]" class="order-row">
                        <div class="min-w-0">
                          <p class="font-medium text-foreground">Pedido {{ shortId(order.id) }}</p>
                          <p class="text-xs text-muted">{{ itemSummary(order) }}</p>
                        </div>
                        <span class="shrink-0 text-xs text-muted">
                          {{ order.updatedAt ?? order.createdAt | date: 'dd/MM' }}
                        </span>
                      </a>
                    </li>
                  }
                </ul>
              } @else {
                <ui-state kind="empty" [icon]="icons.inbox" title="Nenhuma entrega ainda" />
              }
            } @else {
              <ui-state kind="loading" title="Carregando entregas" />
            }
          </section>
        </div>
      }

      <nav aria-labelledby="shortcuts-title">
        <h2 id="shortcuts-title" class="eyebrow mb-3">Acesso rápido</h2>
        <ul class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
    .order-row {
      display: flex;
      align-items: center;
      gap: 1rem;
      padding: 0.875rem 1.25rem;
      font-size: 0.875rem;
      transition: background-color var(--ui-dur-hover) ease;
    }

    .order-row > :first-child {
      flex: 1;
    }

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
      .order-row:hover {
        background: var(--ui-surface-subtle);
      }

      .shortcut:hover {
        box-shadow: inset 0 0 0 1px var(--ui-border-strong);
      }
    }
  `,
})
export class ProfessionalDashboardComponent implements OnInit {
  readonly roleTitle = input.required<string>();
  readonly profileRoute = input.required<string>();

  protected readonly appState = inject(AppStateService);
  private readonly orders = inject(OrderService);
  private readonly wallet = inject(WalletService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly overview = signal<Overview | null>(null);
  protected readonly failed = signal(false);
  private readonly credits = signal<number | null>(null);

  protected readonly icons = {
    arrow: LucideArrowRight,
    done: LucideCircleCheck,
    inbox: LucideInbox,
  };

  protected readonly metrics = computed((): UiMetric[] => {
    const data = this.overview();
    return [
      { label: 'Aguardando aceite', value: data?.pending, hint: 'pedidos novos' },
      { label: 'Em produção', value: data?.inProgress, hint: 'em andamento' },
      { label: 'Em revisão', value: data?.review, hint: 'ajustes pedidos' },
      { label: 'Entregues', value: data?.completed, hint: 'todos os tempos', tone: 'success' },
    ];
  });

  protected readonly shortcuts = computed(() => {
    const credits = this.credits();
    return [
      {
        route: '/admin/professionals/my-services',
        icon: LucideSlidersHorizontal,
        label: 'Meus serviços',
        hint: 'Ofertas e valores',
      },
      {
        route: this.profileRoute(),
        icon: LucideUserRound,
        label: `Perfil de ${this.roleTitle().toLowerCase()}`,
        hint: 'Bio, estilos e amostras',
      },
      {
        route: '/admin/wallet',
        icon: LucideWallet,
        label: 'Minha carteira',
        hint:
          credits === null
            ? 'Saldo e extrato'
            : `${credits.toLocaleString('pt-BR')} créditos disponíveis`,
      },
      {
        route: '/admin/withdrawals',
        icon: LucideBanknote,
        label: 'Meus saques',
        hint: 'Solicitar e acompanhar',
      },
    ];
  });

  ngOnInit(): void {
    this.load();
    this.wallet
      .getWallet()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (w) => this.credits.set(w.availableCredits), error: () => {} });
  }

  load(): void {
    this.failed.set(false);
    this.overview.set(null);
    const count = (status: OrderStatus) =>
      this.orders.page({ status, limit: 1 }).pipe(map((page) => page.total));
    forkJoin({
      pending: this.orders.page({ status: 'PENDING', limit: 5 }),
      inProgress: count('IN_PROGRESS'),
      review: count('REVIEW'),
      completed: this.orders.page({ status: 'COMPLETED', limit: 4 }),
    })
      .pipe(
        map(({ pending, inProgress, review, completed }) => ({
          pending: pending.total,
          inProgress,
          review,
          completed: completed.total,
          queue: pending.items,
          deliveries: completed.items,
        })),
        catchError(() => {
          this.failed.set(true);
          return of(null);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((data) => this.overview.set(data));
  }

  protected shortId(id: string): string {
    return `#${id.slice(0, 8).toUpperCase()}`;
  }

  protected itemSummary(order: Order): string {
    const voice = order.lineItems.filter((item) => item.itemType === 'VOICE').length;
    const production = order.lineItems.length - voice;
    const parts = [];
    if (voice) parts.push(voice === 1 ? '1 locução' : `${voice} locuções`);
    if (production) parts.push(production === 1 ? '1 produção' : `${production} produções`);
    return parts.join(' + ') || 'Pedido';
  }

  protected deadline(order: Order): string | null {
    const dates = order.lineItems
      .map((item) => item.deadlineAt)
      .filter((date): date is string => !!date)
      .sort();
    return dates[0] ?? null;
  }
}
