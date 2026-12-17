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
import { RefundRequest } from '../../../../core/models/wallet.model';
import { LucideArrowLeft } from '@lucide/angular';
import {
  REFUND_STATUS_LABELS,
  refundStatusLabel,
  refundStatusTone,
} from '../../../../core/models/credit-presentation';
import { UiPageHeaderComponent } from '../../../../shared/ui/page-header/ui-page-header';
import { UiStateComponent } from '../../../../shared/ui/state/ui-state';
import { UiStatusComponent } from '../../../../shared/ui/status/ui-status';

@Component({
  selector: 'app-refunds-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    DatePipe,
    SlicePipe,
    LucideArrowLeft,
    UiPageHeaderComponent,
    UiStateComponent,
    UiStatusComponent,
  ],
  template: `
    <div class="page-root mx-auto max-w-4xl space-y-6 p-6">
      <a routerLink="../" class="back-link">
        <svg lucideArrowLeft class="size-4" aria-hidden="true"></svg>Carteira
      </a>
      <ui-page-header title="Reembolsos" description="Suas solicitações de reembolso" />

      <div class="max-w-xs">
        <label for="refunds-status" class="form-label">Status</label>
        <select
          id="refunds-status"
          [value]="statusFilter()"
          (change)="onStatusChange($event)"
          class="form-input"
        >
          <option value="">Todos</option>
          @for (option of statusOptions; track option.value) {
            <option [value]="option.value">{{ option.label }}</option>
          }
        </select>
      </div>

      <section class="overflow-hidden rounded-xl border border-border bg-surface">
        @if (loading()) {
          <ui-state kind="loading" title="Carregando reembolsos" />
        } @else if (failed()) {
          <ui-state kind="error" title="Não foi possível carregar os reembolsos">
            <button type="button" class="btn-secondary" (click)="loadRefunds()">
              Tentar de novo
            </button>
          </ui-state>
        } @else if (refunds().length === 0) {
          <ui-state
            title="Nenhum reembolso encontrado"
            description="Para pedir um reembolso, abra o crédito na lista de créditos."
          />
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead class="bg-surface-subtle">
                <tr>
                  <th scope="col" class="eyebrow px-4 py-3 text-left">Crédito</th>
                  <th scope="col" class="eyebrow px-4 py-3 text-left">Motivo</th>
                  <th scope="col" class="eyebrow px-4 py-3 text-left">Status</th>
                  <th scope="col" class="eyebrow px-4 py-3 text-left">Data</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border">
                @for (refund of refunds(); track refund.id) {
                  <tr class="hover:bg-surface-subtle">
                    <td class="table-cell">
                      <a
                        [routerLink]="['/admin/wallet/credits', refund.creditId]"
                        class="text-link font-mono text-xs"
                        [attr.aria-label]="'Abrir crédito ' + refund.creditId"
                      >
                        {{ refund.creditId | slice: 0 : 8 }}…
                      </a>
                    </td>
                    <td class="table-cell max-w-xs truncate" [title]="refund.reason">
                      {{ refund.reason }}
                    </td>
                    <td class="table-cell">
                      <ui-status [tone]="statusTone(refund.status)">{{
                        statusLabel(refund.status)
                      }}</ui-status>
                    </td>
                    <td class="table-cell text-xs text-muted">
                      {{ refund.createdAt | date: 'dd/MM/yyyy' }}
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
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
  readonly failed = signal(false);
  readonly statusFilter = signal('');
  protected readonly statusOptions = Object.entries(REFUND_STATUS_LABELS).map(([value, label]) => ({
    value,
    label,
  }));
  protected readonly statusLabel = refundStatusLabel;
  protected readonly statusTone = refundStatusTone;

  ngOnInit(): void {
    this.loadRefunds();
  }

  onStatusChange(event: Event): void {
    this.statusFilter.set((event.target as HTMLSelectElement).value);
    this.loadRefunds();
  }

  protected loadRefunds(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.walletService
      .listRefunds({ status: this.statusFilter() || undefined })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => {
          this.refunds.set(r);
          this.loading.set(false);
        },
        error: () => {
          this.failed.set(true);
          this.loading.set(false);
        },
      });
  }
}
