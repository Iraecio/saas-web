import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe, SlicePipe } from '@angular/common';
import { WalletAdminService } from '../../services/wallet-admin';
import { RefundRequest, RefundStatus } from '../../../../core/models/wallet.model';

@Component({
  selector: 'app-refunds-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, DatePipe, SlicePipe],
  template: `
    <div class="p-6 max-w-5xl mx-auto space-y-6">
      <header>
        <h1 class="text-3xl font-bold text-foreground">Reembolsos</h1>
        <p class="mt-1 text-sm text-muted">Aprovar ou rejeitar solicitações de reembolso</p>
      </header>

      <!-- Filtro -->
      <select
        [value]="statusFilter()"
        (change)="onStatusChange($event)"
        class="form-input text-sm w-auto"
      >
        <option value="">Todos os status</option>
        <option value="REQUESTED">Solicitado</option>
        <option value="APPROVED">Aprovado</option>
        <option value="PROCESSING">Processando</option>
        <option value="COMPLETED">Concluído</option>
        <option value="REJECTED">Rejeitado</option>
        <option value="CANCELLED">Cancelado</option>
      </select>

      <!-- Modal ação -->
      @if (actionModal()) {
        <div class="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div
            class="bg-surface rounded-2xl border border-border p-6 max-w-md w-full space-y-4"
          >
            <h3 class="text-lg font-bold text-foreground">
              {{ actionModal()!.action === 'approve' ? 'Aprovar Reembolso' : 'Rejeitar Reembolso' }}
            </h3>
            <form [formGroup]="actionForm" (ngSubmit)="submitAction()" class="space-y-4">
              @if (actionModal()!.action === 'approve') {
                <div>
                  <label
                    class="block text-sm font-medium text-foreground mb-1"
                    >Observações (opcional)</label
                  >
                  <textarea
                    formControlName="field"
                    rows="3"
                    class="form-input w-full text-sm"
                    placeholder="Adicione observações sobre a aprovação..."
                  ></textarea>
                </div>
              } @else {
                <div>
                  <label
                    class="block text-sm font-medium text-foreground mb-1"
                    >Motivo da rejeição *</label
                  >
                  <textarea
                    formControlName="field"
                    rows="3"
                    class="form-input w-full text-sm"
                    placeholder="Informe o motivo da rejeição..."
                    required
                  ></textarea>
                </div>
              }
              @if (actionError()) {
                <p class="text-sm text-danger">{{ actionError() }}</p>
              }
              <div class="flex justify-end gap-3">
                <button
                  type="button"
                  (click)="actionModal.set(null)"
                  class="px-4 py-2 text-sm text-muted"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  [disabled]="
                    acting() ||
                    (actionModal()!.action === 'reject' && !actionForm.getRawValue().field)
                  "
                  class="px-4 py-2 text-sm rounded-lg font-medium disabled:opacity-50 transition-opacity"
                  [class]="
                    actionModal()!.action === 'approve'
                      ? 'bg-success text-surface hover:bg-success'
                      : 'bg-danger text-surface hover:bg-danger-hover'
                  "
                >
                  {{
                    acting()
                      ? 'Processando...'
                      : actionModal()!.action === 'approve'
                        ? 'Aprovar'
                        : 'Rejeitar'
                  }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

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
          <p class="text-sm text-muted text-center py-12">Nenhum reembolso encontrado.</p>
        } @else {
          <table class="w-full text-sm">
            <thead
              class="bg-surface-subtle border-b border-border"
            >
              <tr>
                <th class="text-left px-4 py-3 text-xs font-medium text-muted uppercase">
                  Crédito
                </th>
                <th class="text-left px-4 py-3 text-xs font-medium text-muted uppercase">
                  Usuário
                </th>
                <th class="text-left px-4 py-3 text-xs font-medium text-muted uppercase">
                  Motivo
                </th>
                <th class="text-left px-4 py-3 text-xs font-medium text-muted uppercase">
                  Status
                </th>
                <th class="text-left px-4 py-3 text-xs font-medium text-muted uppercase">
                  Data
                </th>
                <th class="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border">
              @for (refund of refunds(); track refund.id) {
                <tr class="hover:bg-surface-subtle">
                  <td class="px-4 py-3 font-mono text-xs text-muted">
                    {{ refund.creditId | slice: 0 : 8 }}…
                  </td>
                  <td class="px-4 py-3 font-mono text-xs text-muted">
                    {{ refund.requestedBy | slice: 0 : 8 }}…
                  </td>
                  <td class="px-4 py-3 text-foreground max-w-xs truncate">
                    {{ refund.reason }}
                  </td>
                  <td class="px-4 py-3">
                    <span
                      class="text-xs px-2 py-0.5 rounded-full font-medium"
                      [class]="statusBadge(refund.status)"
                    >
                      {{ refund.status }}
                    </span>
                  </td>
                  <td class="px-4 py-3 text-muted text-xs">
                    {{ refund.createdAt | date: 'dd/MM/yyyy' }}
                  </td>
                  <td class="px-4 py-3">
                    @if (refund.status === 'REQUESTED') {
                      <div class="flex items-center gap-2">
                        <button
                          (click)="openAction(refund, 'approve')"
                          class="text-xs text-success hover:text-success font-medium"
                        >
                          Aprovar
                        </button>
                        <button
                          (click)="openAction(refund, 'reject')"
                          class="text-xs text-danger hover:text-danger font-medium"
                        >
                          Rejeitar
                        </button>
                      </div>
                    }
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
export class RefundsAdminPage implements OnInit {
  private readonly walletAdminService = inject(WalletAdminService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly refunds = signal<RefundRequest[]>([]);
  readonly loading = signal(true);
  readonly statusFilter = signal('');
  readonly actionModal = signal<{ refund: RefundRequest; action: 'approve' | 'reject' } | null>(
    null,
  );
  readonly acting = signal(false);
  readonly actionError = signal<string | undefined>(undefined);

  readonly actionForm = this.fb.nonNullable.group({ field: [''] });

  ngOnInit(): void {
    this.loadRefunds();
  }

  onStatusChange(event: Event): void {
    this.statusFilter.set((event.target as HTMLSelectElement).value);
    this.loadRefunds();
  }

  openAction(refund: RefundRequest, action: 'approve' | 'reject'): void {
    this.actionModal.set({ refund, action });
    this.actionError.set(undefined);
    this.actionForm.reset();
  }

  submitAction(): void {
    const modal = this.actionModal();
    if (!modal) return;
    this.acting.set(true);
    this.actionError.set(undefined);

    const field = this.actionForm.getRawValue().field;
    const obs$ =
      modal.action === 'approve'
        ? this.walletAdminService.approveRefund(modal.refund.id, field || undefined)
        : this.walletAdminService.rejectRefund(modal.refund.id, field);

    obs$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.acting.set(false);
        this.actionModal.set(null);
        this.loadRefunds();
      },
      error: (err: Error) => {
        this.acting.set(false);
        this.actionError.set(err.message ?? 'Erro ao processar reembolso');
      },
    });
  }

  private loadRefunds(): void {
    this.loading.set(true);
    this.walletAdminService
      .listAllRefunds({ status: this.statusFilter() || undefined })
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
}
