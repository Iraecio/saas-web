import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LucideChevronRight } from '@lucide/angular';
import { Subscription } from 'rxjs';
import { ApiService } from '../../core/services/api';
import { UiLoaderComponent } from '../../shared/ui/loader/ui-loader';
import { money, periodParams } from './finance-list';

interface Queue {
  count: number;
  cents: number;
}
interface Summary {
  receivedCents: number;
  paidCents: number;
  balanceCents: number;
  purchases: Queue;
  review: Queue | null;
  pending: Queue;
  processing: Queue;
}
@Component({
  imports: [FormsModule, RouterLink, LucideChevronRight, UiLoaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ` <div class="space-y-6">
    <section class="card space-y-5">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 class="text-lg font-semibold">Movimentações confirmadas</h2>
          <p class="text-sm text-muted">Por data de confirmação da compra ou conclusão do saque.</p>
        </div>
        <div class="grid w-full gap-3 sm:w-auto sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label class="form-label"
            >Data inicial<input
              type="date"
              class="form-input mt-1"
              [ngModel]="start()"
              (ngModelChange)="start.set($event); load()"
          /></label>
          <label class="form-label"
            >Data final<input
              type="date"
              class="form-input mt-1"
              [ngModel]="end()"
              (ngModelChange)="end.set($event); load()"
          /></label>
          <button
            class="btn-secondary"
            [disabled]="!start() && !end()"
            (click)="start.set(''); end.set(''); load()"
          >
            Todo o período
          </button>
        </div>
      </div>
      @if (error()) {
        <p class="alert alert-danger" role="alert">
          {{ error() }} <button class="btn-secondary" (click)="load()">Tentar novamente</button>
        </p>
      } @else if (summary(); as s) {
        <dl class="grid gap-5 border-t border-border pt-5 tabular-nums lg:grid-cols-3">
          <div>
            <dt class="text-sm text-muted">Compras recebidas</dt>
            <dd class="mt-1 text-2xl font-bold text-success">{{ money(s.receivedCents) }}</dd>
          </div>
          <div>
            <dt class="text-sm text-muted">Saques pagos</dt>
            <dd class="mt-1 text-2xl font-bold">{{ money(s.paidCents) }}</dd>
          </div>
          <div>
            <dt class="text-sm text-muted">Saldo do período</dt>
            <dd class="mt-1 text-2xl font-bold" [class.text-danger]="s.balanceCents < 0">
              {{ money(s.balanceCents) }}
            </dd>
          </div>
        </dl>
      } @else {
        <ui-loader label="Carregando resumo financeiro" />
      }
    </section>
    @if (summary()) {
      <section>
        <h2 class="text-lg font-semibold">Pendências atuais</h2>
        <p class="mt-1 text-sm text-muted">
          Todos os períodos. Selecione uma fila para consultar os registros.
        </p>
        <div class="mt-4 divide-y divide-border rounded-lg border border-border bg-surface">
          @for (item of queues(); track item.status) {
            <a
              class="flex items-center gap-3 px-4 py-4 hover:bg-surface-subtle"
              [routerLink]="item.path"
              [queryParams]="{ status: item.status }"
            >
              <span
                class="min-w-8 rounded-md bg-surface-subtle px-2 py-1 text-center font-semibold tabular-nums"
                [class.text-warning]="item.queue.count > 0"
                >{{ item.queue.count }}</span
              >
              <span
                class="flex flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm"
              >
                <span>{{ item.label }}</span
                ><strong class="tabular-nums">{{ money(item.queue.cents) }}</strong>
              </span>
              <svg lucideChevronRight class="size-4 text-muted" aria-hidden="true"></svg>
            </a>
          }
        </div>
        @if (summary()?.review) {
          <p class="mt-2 text-xs text-muted">
            As compras com comprovante em análise já estão incluídas nas compras pendentes.
          </p>
        }
      </section>
    }
  </div>`,
})
export class FinanceOverview {
  private readonly api = inject(ApiService);
  private readonly destroy = inject(DestroyRef);
  private request?: Subscription;
  readonly money = money;
  readonly start = signal('');
  readonly end = signal('');
  readonly error = signal('');
  readonly summary = signal<Summary | null>(null);
  readonly queues = computed(() => {
    const s = this.summary();
    if (!s) return [];
    return [
      {
        label: 'Compras pendentes',
        path: 'purchases',
        status: 'PENDING_PAYMENT',
        queue: s.purchases,
      },
      ...(s.review
        ? [
            {
              label: 'Comprovantes para analisar',
              path: 'purchases',
              status: 'REVIEW',
              queue: s.review,
            },
          ]
        : []),
      { label: 'Saques para processar', path: 'withdrawals', status: 'PENDING', queue: s.pending },
      {
        label: 'Saques para confirmar',
        path: 'withdrawals',
        status: 'PROCESSING',
        queue: s.processing,
      },
    ];
  });
  constructor() {
    this.load();
  }
  load() {
    this.request?.unsubscribe();
    this.summary.set(null);
    this.error.set('');
    if (this.start() && this.end() && this.end() < this.start()) {
      this.error.set('A data final deve ser igual ou posterior à inicial.');
      return;
    }
    this.request = this.api
      .get<Summary>('/admin/finance/summary', periodParams(this.start(), this.end()))
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: (s) => this.summary.set(s),
        error: (e) => this.error.set(e.message || 'Não foi possível carregar o resumo.'),
      });
  }
}
