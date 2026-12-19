import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { OrderAdminOrder } from '../../../../core/models/order-admin.model';
import { OrderStatus } from '../../../../core/models/order.model';
import { AppStateService } from '../../../../core/services/app-state';
import { ORDER_STATUS_LABELS } from '../../order-status.util';
import { OrderAdminService } from '../../services/order-admin';
import { LucideArrowLeft } from '@lucide/angular';

@Component({
  selector: 'app-order-admin-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink, LucideArrowLeft],
  template: `
    <div class="page-root mx-auto max-w-7xl space-y-5 p-4 sm:p-6 lg:p-8">
      <nav aria-label="Breadcrumb">
        <a class="back-link" routerLink="/admin/orders/manage"
          ><svg lucideArrowLeft class="size-4" aria-hidden="true"></svg>Gestão de pedidos</a
        >
      </nav>
      @if (loading()) {
        <div class="space-y-4" aria-busy="true" aria-label="Carregando pedido">
          <div class="h-28 animate-pulse rounded-md bg-border/60"></div>
          <div class="h-64 animate-pulse rounded-md bg-border/60"></div>
        </div>
      } @else if (error()) {
        <section class="card py-14 text-center" role="alert">
          <h1 class="text-xl font-semibold">Pedido indisponível</h1>
          <p class="mt-2 text-sm text-muted">{{ error() }}</p>
          <button class="btn-secondary mt-5" type="button" (click)="load()">
            Tentar novamente
          </button>
        </section>
      } @else if (order(); as current) {
        <header
          class="flex flex-col gap-4 border-b border-border pb-5 md:flex-row md:items-end md:justify-between"
        >
          <div>
            <p class="text-xs font-semibold uppercase tracking-[0.18em] text-muted">Pedido</p>
            <h1 class="mt-1 font-mono text-2xl font-semibold sm:text-3xl">
              #{{ shortId(current.id) }}
            </h1>
            <p class="mt-2 text-sm text-muted">
              Criado em {{ current.createdAt | date: 'dd/MM/yyyy HH:mm' }} · Atualizado em
              {{ current.updatedAt | date: 'dd/MM/yyyy HH:mm' }}
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <span class="badge !px-3 !py-2">{{ statusLabel(current.status) }}</span
            ><a
              class="btn-primary inline-flex min-h-11 items-center"
              [routerLink]="['/admin/orders', current.id]"
              >Abrir ações operacionais</a
            >
          </div>
        </header>

        <section
          class="grid gap-3 sm:grid-cols-2"
          [class.lg:grid-cols-4]="!networkOnly()"
          [class.lg:grid-cols-3]="networkOnly()"
          aria-label="Resumo do pedido"
        >
          <article class="card !p-4">
            <p class="text-xs text-muted">Cliente</p>
            <p class="mt-2 font-semibold">{{ current.client.name }}</p>
            <p class="truncate text-xs text-muted">{{ current.client.email }}</p>
          </article>
          @if (!networkOnly()) {
            <article class="card !p-4">
              <p class="text-xs text-muted">Origem</p>
              <p class="mt-2 font-semibold">{{ current.resellerId ? 'Revenda' : 'Plataforma' }}</p>
              <p class="text-xs text-muted">
                {{ current.reseller?.companyName || 'Operação direta' }}
              </p>
            </article>
          }
          <article class="card !p-4">
            <p class="text-xs text-muted">Créditos</p>
            <p class="mt-2 text-2xl font-semibold">{{ credits(current) }}</p>
            <p class="text-xs text-muted">{{ current.lineItems.length }} item(ns)</p>
          </article>
          <article class="card !p-4">
            <p class="text-xs text-muted">Prazo mais próximo</p>
            <p class="mt-2 font-semibold" [class.text-danger]="isOverdue(current)">
              {{ deadline(current) ? (deadline(current) | date: 'dd/MM/yyyy HH:mm') : 'Sem prazo' }}
            </p>
            @if (isOverdue(current)) {
              <p class="text-xs font-medium text-danger">Atrasado</p>
            }
          </article>
        </section>

        <section class="card">
          <div class="flex items-center justify-between gap-3">
            <div>
              <h2 class="text-lg font-semibold">Itens do pedido</h2>
              <p class="text-sm text-muted">
                Serviços, responsáveis, valores e andamento individual.
              </p>
            </div>
            <button class="btn-secondary min-h-11" type="button" (click)="load()">Atualizar</button>
          </div>
          <div class="mt-5 space-y-3">
            @for (item of current.lineItems; track item.id; let index = $index) {
              <article class="rounded-md border border-border p-4">
                <div class="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div>
                    <p class="text-xs font-semibold uppercase tracking-wider text-muted">
                      Item {{ index + 1 }} ·
                      {{ item.itemType === 'VOICE' ? 'Locução' : 'Produção' }}
                    </p>
                    <h3 class="mt-1 font-semibold">
                      {{ item.service?.name || 'Serviço não identificado' }}
                    </h3>
                    <p class="mt-1 text-sm text-muted">
                      {{ item.professional?.name || 'Profissional não atribuído'
                      }}<span class="block sm:inline">{{
                        item.professional?.email ? ' · ' + item.professional?.email : ''
                      }}</span>
                    </p>
                  </div>
                  <div class="flex items-center gap-2">
                    <span class="badge">{{ statusLabel(item.status) }}</span
                    ><strong>{{ item.creditCost }} créditos</strong>
                  </div>
                </div>
                <dl class="mt-4 grid gap-3 border-t border-border pt-4 text-sm sm:grid-cols-3">
                  <div>
                    <dt class="text-xs text-muted">Revisões</dt>
                    <dd>{{ item.revisionCount }} de {{ item.maxRevisions }}</dd>
                  </div>
                  <div>
                    <dt class="text-xs text-muted">Prazo</dt>
                    <dd>
                      {{
                        item.deadlineAt
                          ? (item.deadlineAt | date: 'dd/MM/yyyy HH:mm')
                          : 'Não definido'
                      }}
                    </dd>
                  </div>
                  <div>
                    <dt class="text-xs text-muted">Última atualização</dt>
                    <dd>
                      {{ item.updatedAt ? (item.updatedAt | date: 'dd/MM/yyyy HH:mm') : '—' }}
                    </dd>
                  </div>
                </dl>
                @if (item.briefing) {
                  <div class="mt-4 rounded-md bg-surface-subtle p-3 text-sm">
                    <p class="mb-1 text-xs font-medium text-muted">Briefing</p>
                    <p class="whitespace-pre-wrap">{{ item.briefing }}</p>
                  </div>
                }
                @if (item.deliveryUrl) {
                  <a
                    class="mt-4 inline-flex min-h-11 items-center text-sm font-medium underline"
                    [href]="item.deliveryUrl"
                    target="_blank"
                    rel="noopener"
                    >Abrir entrega em nova aba</a
                  >
                }
              </article>
            }
          </div>
        </section>

        <section class="card">
          <h2 class="text-lg font-semibold">Contexto geral</h2>
          @if (current.briefing) {
            <p class="mt-3 whitespace-pre-wrap text-sm leading-6">{{ current.briefing }}</p>
          } @else {
            <p class="mt-3 text-sm text-muted">Nenhum briefing geral foi informado.</p>
          }
        </section>
        <p class="sr-only" aria-live="polite">{{ announcement() }}</p>
      }
    </div>
  `,
})
export class OrderAdminDetailPage {
  private readonly api = inject(OrderAdminService);
  private readonly appState = inject(AppStateService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  readonly order = signal<OrderAdminOrder | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly announcement = signal('');
  readonly networkOnly = computed(() => this.appState.userRole() === 'RESELLER');

  constructor() {
    this.load();
  }
  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api
      .getById(this.route.snapshot.paramMap.get('id') ?? '')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (order) => {
          this.order.set(order);
          this.loading.set(false);
          this.announcement.set('Pedido atualizado');
        },
        error: (error: Error) => {
          this.error.set(error.message || 'Erro ao carregar pedido');
          this.loading.set(false);
        },
      });
  }
  shortId(id: string): string {
    return id.slice(0, 8).toUpperCase();
  }
  statusLabel(status: OrderStatus): string {
    return ORDER_STATUS_LABELS[status] ?? status;
  }
  credits(order: OrderAdminOrder): number {
    return order.lineItems.reduce((sum, item) => sum + item.creditCost, 0);
  }
  deadline(order: OrderAdminOrder): string | null {
    return (
      order.lineItems
        .map((item) => item.deadlineAt)
        .filter((value): value is string => Boolean(value))
        .sort()[0] ?? null
    );
  }
  isOverdue(order: OrderAdminOrder): boolean {
    const value = this.deadline(order);
    return Boolean(
      value &&
      new Date(value).getTime() < Date.now() &&
      !['COMPLETED', 'CANCELLED'].includes(order.status),
    );
  }
}
