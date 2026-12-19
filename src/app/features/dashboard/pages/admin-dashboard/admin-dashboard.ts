import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AppStateService } from '../../../../core/services/app-state';
import {
  AdminDashboardSummary,
  DashboardMetric,
} from '../../../../core/models/admin-dashboard.model';
import { AdminDashboardService } from '../../services/admin-dashboard';
import { OrderStatus } from '../../../../core/models/order.model';
import { ORDER_STATUS_LABELS } from '../../../orders/order-status.util';
import { LucideDynamicIcon, LucidePackage, LucideUsers, LucideWallet } from '@lucide/angular';
import {
  UiMetric,
  UiMetricStripComponent,
} from '../../../../shared/ui/metric-strip/ui-metric-strip';
import { UiPageHeaderComponent } from '../../../../shared/ui/page-header/ui-page-header';
import { UiStateComponent } from '../../../../shared/ui/state/ui-state';
import { UiStatusComponent, UiTone } from '../../../../shared/ui/status/ui-status';

@Component({
  selector: 'app-admin-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    DatePipe,
    LucideDynamicIcon,
    UiMetricStripComponent,
    UiPageHeaderComponent,
    UiStateComponent,
    UiStatusComponent,
  ],
  template: `
    <div class="mx-auto max-w-[1600px] space-y-6 p-4 sm:p-6 lg:p-8">
      <ui-page-header
        eyebrow="Painel administrativo"
        [title]="'Olá, ' + appState.userName()"
        [description]="
          summary()
            ? 'Atualizado ' + (summary()!.generatedAt | date: 'short')
            : 'Dados oficiais da plataforma'
        "
      />

      @if (error()) {
        <ui-state kind="error" title="Não foi possível carregar o painel" [description]="error()!">
          <button type="button" class="btn-secondary" (click)="load()">Tentar novamente</button>
        </ui-state>
      } @else {
        <ui-metric-strip [metrics]="metrics()" [attr.aria-busy]="loading() || null" />
      }

      @if (summary(); as data) {
        <nav aria-label="Acesso rápido">
          <ul class="grid grid-cols-2 gap-3 lg:grid-cols-4">
            @for (link of shortcuts(); track link.route) {
              <li>
                <a [routerLink]="link.route" class="quick-link">
                  <svg [lucideIcon]="link.icon" class="size-5 text-brand" aria-hidden="true"></svg>
                  {{ link.label }}
                </a>
              </li>
            }
          </ul>
        </nav>

        <section class="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div
            class="overflow-hidden rounded-xl bg-surface text-foreground ring-1 ring-border lg:col-span-2"
          >
            <h2 class="border-b border-border p-4 font-semibold text-foreground">
              Pedidos recentes
            </h2>
            @if (data.recentOrders.length === 0) {
              <p class="p-6 text-sm text-muted">Nenhum pedido no período.</p>
            }
            @for (order of data.recentOrders; track order.id) {
              <a
                [routerLink]="[ordersRoute(), order.id]"
                class="flex justify-between border-b border-border px-5 py-3 text-sm text-foreground hover:bg-surface-subtle last:border-0"
              >
                <span
                  >{{ order.client.name || order.client.email }} ·
                  {{ order.lineItems.length }} item(ns)</span
                ><span class="text-muted">{{ statusLabel(order.status) }}</span>
              </a>
            }
          </div>
          <div class="overflow-hidden rounded-xl bg-surface text-foreground ring-1 ring-border">
            <h2 class="border-b border-border p-4 font-semibold text-foreground">Pendências</h2>
            @if (data.pendingActions.length === 0) {
              <p class="p-6 text-sm text-muted">Nenhuma pendência.</p>
            }
            @for (item of data.pendingActions; track item.type + item.id) {
              <a
                [routerLink]="item.targetPath"
                class="block border-b border-border px-4 py-3 text-sm text-foreground hover:bg-surface-subtle last:border-0"
                ><span class="flex items-center justify-between gap-3"
                  ><span>{{ item.title }}</span
                  ><ui-status [tone]="priorityTone(item.priority)">{{
                    priorityLabel(item.priority)
                  }}</ui-status></span
                ></a
              >
            }
          </div>
        </section>
      }
    </div>
  `,
  styles: [
    `
      .quick-link {
        display: flex;
        min-height: 3.5rem;
        align-items: center;
        gap: 0.625rem;
        padding: 0.875rem 1rem;
        border-radius: var(--ui-radius-lg);
        background: var(--ui-surface);
        color: var(--ui-foreground);
        font-size: 0.875rem;
        font-weight: 500;
        box-shadow: inset 0 0 0 1px var(--ui-border);
        transition: box-shadow var(--ui-dur-hover) ease;
      }
      @media (hover: hover) and (pointer: fine) {
        .quick-link:hover {
          box-shadow: inset 0 0 0 1px var(--ui-border-strong);
        }
      }
    `,
  ],
})
export class AdminDashboardComponent implements OnInit {
  protected readonly appState = inject(AppStateService);
  private readonly service = inject(AdminDashboardService);
  private readonly destroyRef = inject(DestroyRef);
  readonly summary = signal<AdminDashboardSummary | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  private readonly labels = [
    'Pedidos no período',
    'Usuários ativos',
    'Créditos consumidos',
    'Profissionais disponíveis',
  ];

  protected readonly metrics = computed((): UiMetric[] => {
    const data = this.summary();
    if (!data) return this.labels.map((label) => ({ label, value: null }));
    return this.cards(data).map((card) => ({
      label: card.label,
      value: `${card.metric.current.toLocaleString('pt-BR')}${this.unit(card.metric) ? ' ' + this.unit(card.metric) : ''}`,
      hint: this.comparison(card.metric),
    }));
  });

  /** Superadmin, revenda e gestor têm a gestão de pedidos; os demais usam a lista comum. */
  protected readonly ordersRoute = computed(() =>
    ['SUPER_ADMIN', 'RESELLER', 'RESELLER_MANAGER'].includes(this.appState.userRole() ?? '')
      ? '/admin/orders/manage'
      : '/admin/orders',
  );

  /** A gestão de créditos só aceita SUPER_ADMIN; o ADMIN consulta pedidos pela própria lista. */
  protected readonly shortcuts = computed(() => {
    const superAdmin = this.appState.userRole() === 'SUPER_ADMIN';
    return [
      { route: '/admin/users', icon: LucideUsers, label: 'Usuários' },
      {
        route: this.ordersRoute(),
        icon: LucidePackage,
        label: 'Pedidos',
      },
      ...(superAdmin
        ? [{ route: '/admin/finance/credits', icon: LucideWallet, label: 'Créditos' }]
        : []),
    ];
  });

  ngOnInit(): void {
    this.load();
  }
  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.service
      .getSummary({ timezone: Intl.DateTimeFormat().resolvedOptions().timeZone })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.summary.set(data);
          this.loading.set(false);
        },
        error: (error: Error) => {
          this.error.set(error.message || 'Não foi possível carregar o dashboard.');
          this.loading.set(false);
        },
      });
  }
  priorityLabel(priority: string): string {
    return { HIGH: 'Alta', MEDIUM: 'Média', LOW: 'Baixa' }[priority] ?? priority;
  }
  priorityTone(priority: string): UiTone {
    return priority === 'HIGH' ? 'danger' : priority === 'MEDIUM' ? 'warning' : 'neutral';
  }
  statusLabel(status: string): string {
    return ORDER_STATUS_LABELS[status as OrderStatus] ?? status;
  }
  cards(data: AdminDashboardSummary) {
    return [
      { label: 'Pedidos no período', metric: data.metrics.ordersCreated },
      { label: 'Usuários ativos', metric: data.metrics.activeUsers },
      { label: 'Créditos consumidos', metric: data.metrics.creditsSpent },
      { label: 'Profissionais disponíveis', metric: data.metrics.availableProfessionals },
    ];
  }
  comparison(metric: DashboardMetric): string {
    return metric.variationPercent === null
      ? 'Sem base de comparação'
      : `${metric.variationPercent >= 0 ? '+' : ''}${metric.variationPercent}% vs. período anterior`;
  }
  unit(metric: DashboardMetric): string {
    return metric.unit === 'CREDITS' ? 'créditos' : '';
  }
}
