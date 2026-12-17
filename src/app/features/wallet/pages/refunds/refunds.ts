import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe, SlicePipe } from '@angular/common';
import { WalletService } from '../../services/wallet';
import { RefundRequest, RefundStatus } from '../../../../core/models/wallet.model';
import {
  LucideArrowLeft,
} from '@lucide/angular';

@Component({
  selector: 'app-refunds-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DatePipe, SlicePipe, LucideArrowLeft],
  template: `
    <div class="p-6 max-w-4xl mx-auto space-y-6">
      <header class="flex items-center justify-between">
        <div>
          <h1 class="text-3xl font-bold text-foreground">Reembolsos</h1>
          <p class="mt-1 text-sm text-muted">Suas solicitações de reembolso</p>
        </div>
        <a
          routerLink="../"
          class="back-link"
          ><svg lucideArrowLeft class="size-4" aria-hidden="true"></svg>Voltar</a
        >
      </header>

      <!-- Filtros -->
      <div>
        <select
          [value]="statusFilter()"
          (change)="onStatusChange($event)"
          class="form-input text-sm py-1.5 px-3 w-auto"
        >
          <option value="">Todos os status</option>
          <option value="REQUESTED">Solicitado</option>
          <option value="APPROVED">Aprovado</option>
          <option value="PROCESSING">Processando</option>
          <option value="COMPLETED">Concluído</option>
          <option value="REJECTED">Rejeitado</option>
          <option value="CANCELLED">Cancelado</option>
        </select>
      </div>

      <!-- Tabela -->
      <section
        class="bg-surface rounded-xl border border-border overflow-hidden"
      >
        @if (loading()) {
          <div class="flex justify-center py-12">
            <div
              class="w-6 h-6 border-2 border-border-strong border-t-transparent rounded-full animate-spin"
            ></div>
          </div>
        } @else if (refunds().length === 0) {
          <p class="text-muted text-sm text-center py-12">Nenhum reembolso encontrado.</p>
        } @else {
          <table class="w-full text-sm">
            <thead
              class="bg-surface-subtle border-b border-border"
            >
              <tr>
                <th
                  class="text-left px-6 py-3 text-xs font-medium text-muted uppercase tracking-wider"
                >
                  Crédito
                </th>
                <th
                  class="text-left px-6 py-3 text-xs font-medium text-muted uppercase tracking-wider"
                >
                  Motivo
                </th>
                <th
                  class="text-left px-6 py-3 text-xs font-medium text-muted uppercase tracking-wider"
                >
                  Status
                </th>
                <th
                  class="text-left px-6 py-3 text-xs font-medium text-muted uppercase tracking-wider"
                >
                  Data
                </th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border">
              @for (refund of refunds(); track refund.id) {
                <tr class="hover:bg-surface-subtle transition-colors">
                  <td class="px-6 py-4">
                    <a
                      [routerLink]="['/admin/wallet/credits', refund.creditId]"
                      class="font-mono text-xs text-primary-600 hover:underline"
                    >
                      {{ refund.creditId | slice: 0 : 8 }}…
                    </a>
                  </td>
                  <td class="px-6 py-4 text-foreground max-w-xs truncate">
                    {{ refund.reason }}
                  </td>
                  <td class="px-6 py-4">
                    <span
                      class="text-xs px-2 py-0.5 rounded-full font-medium"
                      [class]="statusBadge(refund.status)"
                    >
                      {{ statusLabel(refund.status) }}
                    </span>
                  </td>
                  <td class="px-6 py-4 text-muted text-xs">
                    {{ refund.createdAt | date: 'dd/MM/yyyy' }}
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </section>
    </div>
  `,
})
export class RefundsListPage implements OnInit {
  private readonly walletService = inject(WalletService);
  private readonly destroyRef = inject(DestroyRef);

  readonly refunds = signal<RefundRequest[]>([]);
  readonly loading = signal(true);
  readonly statusFilter = signal('');

  ngOnInit(): void {
    this.loadRefunds();
  }

  onStatusChange(event: Event): void {
    this.statusFilter.set((event.target as HTMLSelectElement).value);
    this.loadRefunds();
  }

  private loadRefunds(): void {
    this.loading.set(true);
    this.walletService
      .listRefunds({ status: this.statusFilter() || undefined })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => {
          this.refunds.set(r);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  statusBadge(status: RefundStatus): string {
    const map: Record<RefundStatus, string> = {
      REQUESTED: 'bg-brand-subtle text-brand',
      APPROVED: 'bg-success-subtle text-success',
      PROCESSING: 'bg-warning-subtle text-warning',
      COMPLETED: 'bg-success-subtle text-success',
      REJECTED: 'bg-danger-subtle text-danger',
      CANCELLED: 'bg-surface-subtle text-muted',
    };
    return map[status] ?? 'bg-surface-subtle text-foreground';
  }

  statusLabel(status: RefundStatus): string {
    const map: Record<RefundStatus, string> = {
      REQUESTED: 'Solicitado',
      APPROVED: 'Aprovado',
      PROCESSING: 'Processando',
      COMPLETED: 'Concluído',
      REJECTED: 'Rejeitado',
      CANCELLED: 'Cancelado',
    };
    return map[status] ?? status;
  }
}
