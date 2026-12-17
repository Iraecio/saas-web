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
  LucideArrowRight,
  LucideBuilding2,
  LucideClapperboard,
  LucideDynamicIcon,
  LucideMic,
  LucidePlus,
} from '@lucide/angular';
import { forkJoin, map } from 'rxjs';
import { UserRole } from '../../../../core/models/user.model';
import { roleLabel } from '../../../../core/models/user-role-presentation';
import { RoleRequest } from '../../../../core/models/role-request.model';
import { AppStateService } from '../../../../core/services/app-state';
import {
  UiMetric,
  UiMetricStripComponent,
} from '../../../../shared/ui/metric-strip/ui-metric-strip';
import { UiPageHeaderComponent } from '../../../../shared/ui/page-header/ui-page-header';
import { UiStatusComponent, UiTone } from '../../../../shared/ui/status/ui-status';
import { OrderService } from '../../../orders/services/order';
import { RoleRequestService } from '../../../role-requests/services/role-request';

const REQUEST_STATUS: Record<string, { label: string; tone: UiTone }> = {
  PENDING: { label: 'Em análise', tone: 'warning' },
  APPROVED: { label: 'Aprovado', tone: 'success' },
  REJECTED: { label: 'Rejeitado', tone: 'danger' },
};

@Component({
  selector: 'app-client-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    LucideDynamicIcon,
    RouterLink,
    UiMetricStripComponent,
    UiPageHeaderComponent,
    UiStatusComponent,
  ],
  template: `
    <div class="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
      <ui-page-header
        [title]="'Olá, ' + appState.userName()"
        [description]="
          isDirectClient()
            ? 'Bem-vindo à plataforma. Vamos configurar seu perfil.'
            : 'O que você precisa hoje?'
        "
      />

      @if (isDirectClient()) {
        <section class="callout" aria-labelledby="upgrade-title">
          <div class="min-w-0">
            <h2 id="upgrade-title" class="text-lg">
              Quer atuar como revendedor, locutor ou produtor?
            </h2>
            <p class="mt-1 text-sm text-muted">
              Solicite a mudança de papel e nossa equipe vai analisar seu perfil.
            </p>
          </div>
          @if (!hasPendingRequest()) {
            <a routerLink="/admin/role-requests/new" class="btn-primary shrink-0">
              Solicitar mudança de papel
              <svg [lucideIcon]="icons.arrow" class="size-4" aria-hidden="true"></svg>
            </a>
          }
        </section>

        @if (latestRequest(); as req) {
          <section class="card" aria-labelledby="request-title">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div class="min-w-0">
                <h2 id="request-title" class="text-base">
                  Solicitação para {{ roleName(req.requestedRole) }}
                </h2>
                <p class="mt-1 text-sm text-muted">Enviada em {{ formatDate(req.createdAt) }}</p>
              </div>
              <ui-status [tone]="statusOf(req.status).tone">{{
                statusOf(req.status).label
              }}</ui-status>
            </div>
            @if (req.status === 'REJECTED' && req.rejectionReason) {
              <p class="alert alert-danger mt-4">
                <span
                  ><strong class="font-semibold">Motivo:</strong> {{ req.rejectionReason }}</span
                >
              </p>
            }
            <a
              routerLink="/admin/role-requests/my"
              class="text-link mt-4 inline-flex items-center gap-1.5 text-sm"
            >
              Ver histórico completo
              <svg [lucideIcon]="icons.arrow" class="size-4" aria-hidden="true"></svg>
            </a>
          </section>
        }

        <section aria-labelledby="roles-title">
          <h2 id="roles-title" class="sr-only">Papéis disponíveis</h2>
          <ul class="role-grid">
            @for (role of roles; track role.title) {
              <li class="role-grid__item">
                <span class="role-grid__icon" aria-hidden="true">
                  <svg [lucideIcon]="role.icon" class="size-5"></svg>
                </span>
                <h3 class="mt-3 text-base">{{ role.title }}</h3>
                <p class="mt-1 text-sm text-muted">{{ role.description }}</p>
              </li>
            }
          </ul>
        </section>
      } @else {
        <section class="callout" aria-labelledby="order-cta-title">
          <div class="min-w-0">
            <h2 id="order-cta-title" class="text-lg">Precisa de uma locução?</h2>
            <p class="mt-1 text-sm text-muted">Faça seu pedido e acompanhe cada etapa por aqui.</p>
          </div>
          <a routerLink="/admin/orders/new" class="btn-primary shrink-0">
            <svg [lucideIcon]="icons.plus" class="size-4" aria-hidden="true"></svg>
            Novo pedido
          </a>
        </section>

        @if (metrics(); as list) {
          <section aria-label="Resumo dos seus pedidos" [attr.aria-busy]="loadingStats() || null">
            <ui-metric-strip [metrics]="list" />
          </section>
        }
      }
    </div>
  `,
  styles: `
    .callout {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      padding: 1.25rem;
      border-radius: var(--ui-radius-lg);
      background: var(--ui-surface);
      box-shadow:
        inset 3px 0 0 var(--ui-primary),
        inset 0 0 0 1px var(--ui-border);
    }

    @media (width >= 48rem) {
      .callout {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
        padding: 1.5rem;
      }
    }

    .role-grid {
      display: grid;
      overflow: hidden;
      border-radius: var(--ui-radius-lg);
      background: var(--ui-surface);
      box-shadow: inset 0 0 0 1px var(--ui-border);
    }

    @media (width >= 48rem) {
      .role-grid {
        grid-template-columns: repeat(3, 1fr);
      }
    }

    .role-grid__item {
      padding: 1.25rem;
    }

    .role-grid__item + .role-grid__item {
      box-shadow: inset 0 1px 0 var(--ui-border);
    }

    @media (width >= 48rem) {
      .role-grid__item + .role-grid__item {
        box-shadow: inset 1px 0 0 var(--ui-border);
      }
    }

    .role-grid__icon {
      display: grid;
      width: 2.5rem;
      height: 2.5rem;
      place-items: center;
      border-radius: var(--ui-radius-md);
      background: var(--ui-brand-subtle);
      color: var(--ui-primary);
    }
  `,
})
export class ClientDashboardComponent implements OnInit {
  protected readonly appState = inject(AppStateService);
  private readonly roleRequestService = inject(RoleRequestService);
  private readonly orders = inject(OrderService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly requests = signal<RoleRequest[]>([]);
  /** null enquanto carrega; undefined quando a consulta falhou (os números ficam ocultos). */
  private readonly stats = signal<
    { total: number; completed: number; cancelled: number; review: number } | null | undefined
  >(null);
  protected readonly loadingStats = computed(() => this.stats() === null);

  protected readonly icons = { arrow: LucideArrowRight, plus: LucidePlus };
  protected readonly roles = [
    {
      icon: LucideMic,
      title: 'Locutor',
      description: 'Trabalhe com locuções comerciais, narrações e vinhetas.',
    },
    {
      icon: LucideBuilding2,
      title: 'Revendedor',
      description: 'Gerencie seus clientes e revenda nossos serviços.',
    },
    {
      icon: LucideClapperboard,
      title: 'Produtor',
      description: 'Produza conteúdo de áudio e vídeo para seus clientes.',
    },
  ];

  protected readonly isDirectClient = computed(() => {
    const user = this.appState.user();
    return !!user && !user.resellerId;
  });

  protected readonly latestRequest = computed(() => this.requests()[0] ?? null);
  protected readonly hasPendingRequest = computed(() =>
    this.requests().some((r) => r.status === 'PENDING'),
  );

  protected readonly metrics = computed((): UiMetric[] | null => {
    const stats = this.stats();
    if (stats === undefined) return null;
    const value = (n: number) => (stats ? n : null);
    const active = stats ? stats.total - stats.completed - stats.cancelled : 0;
    return [
      { label: 'Em andamento', value: value(active), hint: 'pedidos ativos' },
      { label: 'Total de pedidos', value: value(stats?.total ?? 0), hint: 'todos os tempos' },
      {
        label: 'Entregues',
        value: value(stats?.completed ?? 0),
        hint: 'finalizados',
        tone: 'success',
      },
      { label: 'Em revisão', value: value(stats?.review ?? 0), hint: 'aguardando você' },
    ];
  });

  ngOnInit(): void {
    if (this.isDirectClient()) {
      this.roleRequestService
        .listMine()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (requests) => this.requests.set(requests),
          error: () => this.requests.set([]),
        });
      return;
    }

    // Só os totais interessam: limit=1 traz a contagem sem carregar a lista.
    const count = (status?: 'COMPLETED' | 'CANCELLED' | 'REVIEW') =>
      this.orders.page({ status, limit: 1 }).pipe(map((page) => page.total));
    forkJoin({
      total: count(),
      completed: count('COMPLETED'),
      cancelled: count('CANCELLED'),
      review: count('REVIEW'),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (stats) => this.stats.set(stats),
        error: () => this.stats.set(undefined),
      });
  }

  protected roleName(role: string): string {
    return roleLabel(role as UserRole);
  }

  protected statusOf(status: string): { label: string; tone: UiTone } {
    return REQUEST_STATUS[status] ?? { label: status, tone: 'neutral' };
  }

  protected formatDate(date: string): string {
    return new Date(date).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
}
