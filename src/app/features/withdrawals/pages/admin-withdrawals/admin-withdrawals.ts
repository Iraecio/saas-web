import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, finalize } from 'rxjs';
import { NotificationService } from '../../../../core/services/notification';
import { WithdrawalService } from '../../services/withdrawal';
import { WITHDRAWAL_STATUS_LABELS } from '../../withdrawal-status.util';
import { WithdrawalRequest, WithdrawalStatus } from '../../../../core/models/withdrawal.model';
import { UiModalComponent } from '../../../../shared/ui/dialog/dialog';
import { UiMetric } from '../../../../shared/ui/metric-strip/ui-metric-strip';
import { UiStateComponent } from '../../../../shared/ui/state/ui-state';
import { UiStatusComponent, UiTone } from '../../../../shared/ui/status/ui-status';
import { FinanceList, money } from '../../../finance/finance-list';
import { FinanceTable } from '../../../finance/finance-table';

interface WithdrawalResults {
  items: WithdrawalRequest[];
  total: number;
  pendingCents: number;
  processingCents: number;
  paidCents: number;
}
@Component({
  styleUrl: '../../../finance/finance-rows.css',
  selector: 'app-admin-withdrawals',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    FormsModule,
    FinanceTable,
    UiModalComponent,
    UiStatusComponent,
    UiStateComponent,
  ],
  templateUrl: './admin-withdrawals.html',
})
export class AdminWithdrawalsPage {
  private readonly svc = inject(WithdrawalService);
  private readonly notify = inject(NotificationService);
  private readonly destroy = inject(DestroyRef);
  readonly labels = WITHDRAWAL_STATUS_LABELS;
  readonly tones: Record<WithdrawalStatus, UiTone> = {
    PENDING: 'warning',
    PROCESSING: 'info',
    COMPLETED: 'success',
    REJECTED: 'danger',
  };
  readonly money = money;
  readonly list = new FinanceList<WithdrawalRequest, WithdrawalResults>(
    '/withdrawals',
    this.labels,
    'Profissional, ID ou referência',
  );
  readonly metrics = computed<UiMetric[]>(() => {
    const data = this.list.data();
    if (!data) return [];
    return [
      { label: 'Solicitações', value: data.total },
      { label: 'Pendente', value: money(data.pendingCents) },
      { label: 'Em processamento', value: money(data.processingCents) },
      { label: 'Pago', value: money(data.paidCents), tone: 'success' },
    ];
  });
  readonly selected = signal<WithdrawalRequest | null>(null);
  readonly busy = signal(false);
  readonly rejecting = signal(false);
  readonly reason = signal('');
  readonly reference = signal('');
  readonly proof = signal<File | undefined>(undefined);
  readonly proofError = signal('');
  readonly signedUrl = signal('');
  open(row: WithdrawalRequest) {
    this.rejecting.set(false);
    this.reference.set('');
    this.reason.set('');
    this.proof.set(undefined);
    this.proofError.set('');
    this.signedUrl.set('');
    this.selected.set(row);
    if (row.hasProof)
      this.svc
        .proof(row.id)
        .pipe(takeUntilDestroyed(this.destroy))
        .subscribe({
          next: (r) => {
            if (this.selected() === row) this.signedUrl.set(r.signedUrl);
          },
          error: () => {
            if (this.selected() === row)
              this.proofError.set(
                'Não foi possível abrir o comprovante. Reabra o saque para tentar novamente.',
              );
          },
        });
  }
  chooseFile(input: HTMLInputElement) {
    const file = input.files?.[0];
    this.proof.set(file);
    this.proofError.set(
      file &&
        (file.size > 10 * 1024 * 1024 ||
          !['image/jpeg', 'image/png', 'application/pdf'].includes(file.type))
        ? 'Escolha um PDF, PNG ou JPEG de até 10 MB.'
        : '',
    );
  }
  submit() {
    const row = this.selected();
    if (!row || this.busy() || !['PENDING', 'PROCESSING'].includes(row.status)) return;
    let request: Observable<WithdrawalRequest>;
    let message: string;
    if (this.rejecting()) {
      const reason = this.reason().trim();
      if (!reason) return;
      request = this.svc.reject(row.id, { reason });
      message = 'Saque rejeitado. Créditos liberados.';
    } else if (row.status === 'PENDING') {
      request = this.svc.process(row.id);
      message = 'Saque em processamento.';
    } else {
      const paymentReference = this.reference().trim();
      if (!paymentReference || this.proofError()) return;
      request = this.svc.complete(row.id, { paymentReference }, this.proof());
      message = 'Pagamento confirmado.';
    }
    this.busy.set(true);
    request
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.selected.set(null);
          this.notify.success(message);
          this.list.load();
        },
        error: (e) => this.notify.error(e.message || 'Não foi possível atualizar o saque.'),
      });
  }
  exportCsv() {
    this.list.exportCsv(
      'saques',
      [
        'ID',
        'Solicitado em',
        'Profissional',
        'E-mail',
        'Créditos',
        'Valor (R$)',
        'Status',
        'Processado em',
        'Pago em',
        'Referência',
        'Motivo da rejeição',
      ],
      (w) => [
        w.id,
        w.requestedAt,
        w.professional?.name,
        w.professional?.email,
        w.creditAmount,
        (w.amountCents / 100).toFixed(2),
        this.labels[w.status],
        w.processedAt,
        w.completedAt,
        w.paymentReference,
        w.rejectionReason,
      ],
    );
  }
}
