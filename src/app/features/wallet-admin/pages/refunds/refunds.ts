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
import {
  REFUND_STATUS_LABELS,
  refundStatusLabel,
  refundStatusTone,
} from '../../../../core/models/credit-presentation';
import { RefundRequest } from '../../../../core/models/wallet.model';
import { NotificationService } from '../../../../core/services/notification';
import { UiModalComponent } from '../../../../shared/ui/dialog/dialog';
import { UiLoaderComponent } from '../../../../shared/ui/loader/ui-loader';
import { UiPageHeaderComponent } from '../../../../shared/ui/page-header/ui-page-header';
import { UiStateComponent } from '../../../../shared/ui/state/ui-state';
import { UiStatusComponent } from '../../../../shared/ui/status/ui-status';

@Component({
  selector: 'app-refunds-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    DatePipe,
    SlicePipe,
    UiLoaderComponent,
    UiModalComponent,
    UiPageHeaderComponent,
    UiStateComponent,
    UiStatusComponent,
  ],
  template: `
    <div class="page-root mx-auto max-w-5xl space-y-6 p-6">
      <ui-page-header
        title="Reembolsos"
        description="Aprove ou rejeite solicitações de reembolso"
      />

      <div class="max-w-xs">
        <label for="refund-status" class="form-label">Status</label>
        <select
          id="refund-status"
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

      <ui-modal
        [open]="actionOpen()"
        [title]="actionModal()?.action === 'reject' ? 'Rejeitar reembolso' : 'Aprovar reembolso'"
        size="sm"
        (closed)="closeAction()"
      >
        <form
          id="refund-action-form"
          [formGroup]="actionForm"
          (ngSubmit)="submitAction()"
          class="space-y-4"
          novalidate
        >
          @if (actionModal()?.action === 'reject') {
            <div>
              <label for="refund-field" class="form-label">
                Motivo da rejeição <span class="text-danger" aria-hidden="true">*</span>
              </label>
              <textarea
                id="refund-field"
                formControlName="field"
                rows="3"
                required
                class="form-input"
                placeholder="O usuário verá este motivo"
              ></textarea>
              @if (missingReason()) {
                <p class="form-error">Informe o motivo da rejeição.</p>
              }
            </div>
          } @else {
            <div>
              <label for="refund-field" class="form-label">Observações (opcional)</label>
              <textarea
                id="refund-field"
                formControlName="field"
                rows="3"
                class="form-input"
                placeholder="Algo que a equipe deva saber sobre a aprovação"
              ></textarea>
            </div>
          }
          @if (actionError()) {
            <p class="alert alert-danger" role="alert">{{ actionError() }}</p>
          }
        </form>
        <footer uiModalFooter class="ui-dialog__footer">
          <button type="button" class="btn-ghost" (click)="closeAction()">Cancelar</button>
          <button
            type="submit"
            form="refund-action-form"
            [class]="actionModal()?.action === 'reject' ? 'btn-danger' : 'btn-primary'"
            [disabled]="acting()"
            [attr.aria-busy]="acting() || null"
          >
            @if (acting()) {
              <ui-loader size="sm" />
              Processando…
            } @else {
              {{ actionModal()?.action === 'reject' ? 'Rejeitar' : 'Aprovar' }}
            }
          </button>
        </footer>
      </ui-modal>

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
            description="Pedidos de reembolso dos usuários aparecem aqui."
          />
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead class="bg-surface-subtle">
                <tr>
                  <th scope="col" class="eyebrow px-4 py-3 text-left">Crédito</th>
                  <th scope="col" class="eyebrow px-4 py-3 text-left">Usuário</th>
                  <th scope="col" class="eyebrow px-4 py-3 text-left">Motivo</th>
                  <th scope="col" class="eyebrow px-4 py-3 text-left">Status</th>
                  <th scope="col" class="eyebrow px-4 py-3 text-left">Data</th>
                  <th scope="col" class="px-4 py-3"><span class="sr-only">Ações</span></th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border">
                @for (refund of refunds(); track refund.id) {
                  <tr class="hover:bg-surface-subtle">
                    <td class="table-cell font-mono text-xs text-muted" [title]="refund.creditId">
                      {{ refund.creditId | slice: 0 : 8 }}…
                    </td>
                    <td
                      class="table-cell font-mono text-xs text-muted"
                      [title]="refund.requestedBy"
                    >
                      {{ refund.requestedBy | slice: 0 : 8 }}…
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
                    <td class="table-cell">
                      @if (refund.status === 'REQUESTED') {
                        <div class="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            class="btn-ghost min-h-9 text-danger"
                            (click)="openAction(refund, 'reject')"
                          >
                            Rejeitar
                          </button>
                          <button
                            type="button"
                            class="btn-secondary min-h-9"
                            (click)="openAction(refund, 'approve')"
                          >
                            Aprovar
                          </button>
                        </div>
                      }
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
export class RefundsAdminPage implements OnInit {
  private readonly walletAdminService = inject(WalletAdminService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly notify = inject(NotificationService);

  readonly refunds = signal<RefundRequest[]>([]);
  readonly loading = signal(true);
  readonly failed = signal(false);
  readonly actionOpen = signal(false);
  readonly missingReason = signal(false);
  readonly statusFilter = signal('');
  protected readonly statusOptions = Object.entries(REFUND_STATUS_LABELS).map(([value, label]) => ({
    value,
    label,
  }));
  protected readonly statusLabel = refundStatusLabel;
  protected readonly statusTone = refundStatusTone;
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
    this.missingReason.set(false);
    this.actionForm.reset();
    this.actionOpen.set(true);
  }

  closeAction(): void {
    this.actionOpen.set(false);
  }

  submitAction(): void {
    const modal = this.actionModal();
    if (!modal || this.acting()) return;
    const field = this.actionForm.getRawValue().field.trim();
    if (modal.action === 'reject' && !field) {
      this.missingReason.set(true);
      document.getElementById('refund-field')?.focus();
      return;
    }
    this.missingReason.set(false);
    this.acting.set(true);
    this.actionError.set(undefined);

    const obs$ =
      modal.action === 'approve'
        ? this.walletAdminService.approveRefund(modal.refund.id, field || undefined)
        : this.walletAdminService.rejectRefund(modal.refund.id, field);

    obs$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.acting.set(false);
        this.actionOpen.set(false);
        this.notify.success(
          modal.action === 'approve' ? 'Reembolso aprovado.' : 'Reembolso rejeitado.',
        );
        this.loadRefunds();
      },
      error: (err: Error) => {
        this.acting.set(false);
        this.actionError.set(err.message ?? 'Erro ao processar reembolso');
      },
    });
  }

  protected loadRefunds(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.walletAdminService
      .listAllRefunds({ status: this.statusFilter() || undefined })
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
