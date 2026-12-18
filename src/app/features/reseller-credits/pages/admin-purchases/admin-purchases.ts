import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

import {
  CreditPurchase,
  PaymentProof,
  PaymentTransaction,
} from '../../../../core/models/reseller-credit.model';
import { LucideExternalLink, LucideFileText, LucideSend } from '@lucide/angular';
import { NotificationService } from '../../../../core/services/notification';
import { UiDialogService, UiModalComponent } from '../../../../shared/ui/dialog/dialog';
import { UiLoaderComponent } from '../../../../shared/ui/loader/ui-loader';
import { UiMetric } from '../../../../shared/ui/metric-strip/ui-metric-strip';
import { AppStateService } from '../../../../core/services/app-state';
import { ImpersonationService } from '../../../../core/services/impersonation';
import { FinanceList, money } from '../../../finance/finance-list';
import { FinanceTable } from '../../../finance/finance-table';
import { UiStateComponent } from '../../../../shared/ui/state/ui-state';
import { UiStatusComponent, UiTone } from '../../../../shared/ui/status/ui-status';
import {
  paymentEventLabel,
  paymentStatusLabel,
  paymentStatusTone,
} from '../../payment-presentation';
import { ResellerCreditService } from '../../services/reseller-credit';

interface PurchaseResults {
  items: CreditPurchase[];
  total: number;
  confirmedCredits: number;
  confirmedCents: number;
  pending: number;
}

@Component({
  styleUrl: '../../../finance/finance-rows.css',
  selector: 'app-admin-credit-purchases',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    CurrencyPipe,
    DatePipe,

    LucideExternalLink,
    LucideFileText,
    LucideSend,
    UiLoaderComponent,

    UiModalComponent,
    FinanceTable,
    UiStateComponent,
    UiStatusComponent,
  ],
  template: `
    <app-finance-table
      title="Compras de créditos"
      [list]="list"
      [metrics]="metrics()"
      (download)="exportCsv()"
    >
      <section class="overflow-x-auto rounded-xl border border-border bg-surface">
        <table class="w-full min-w-[64rem] text-sm">
          <thead class="bg-surface-subtle">
            <tr>
              <th scope="col" class="eyebrow px-4 py-3 text-left">Pedido</th>
              <th scope="col" class="eyebrow px-4 py-3 text-left">Revenda</th>
              <th scope="col" class="eyebrow px-4 py-3 text-left">Solicitante</th>
              <th scope="col" class="eyebrow px-4 py-3 text-right">Créditos</th>
              <th scope="col" class="eyebrow px-4 py-3 text-right">Valor</th>
              <th scope="col" class="eyebrow px-4 py-3 text-left">Pagamento</th>
              <th scope="col" class="eyebrow px-4 py-3 text-left">Status</th>
              <th scope="col" class="px-4 py-3"><span class="sr-only">Ações</span></th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            @for (purchase of list.data()?.items ?? []; track purchase.id) {
              <tr class="hover:bg-surface-subtle">
                <td data-label="Pedido" class="table-cell">
                  <code class="text-xs" [title]="purchase.id">{{ purchase.id.slice(0, 8) }}</code>
                  <span class="block text-xs text-muted">{{
                    purchase.createdAt | date: 'dd/MM/yyyy HH:mm'
                  }}</span>
                </td>
                <td data-label="Revenda" class="table-cell font-medium">
                  {{ purchase.reseller?.companyName || purchase.resellerId }}
                </td>
                <td data-label="Solicitante" class="table-cell">
                  {{
                    transactionFor(purchase)?.payer?.name || purchase.reseller?.owner?.name || '—'
                  }}
                  <span class="block text-xs text-muted">{{
                    transactionFor(purchase)?.payer?.email || purchase.reseller?.owner?.email
                  }}</span>
                </td>
                <td data-label="Créditos" class="table-cell text-right">
                  {{ purchase.creditAmount }}
                </td>
                <td data-label="Valor" class="table-cell text-right">
                  {{ purchase.totalCents / 100 | currency: 'BRL' }}
                </td>
                <td data-label="Pagamento" class="table-cell">
                  {{ paymentMethod(transactionFor(purchase)) }}
                </td>
                <td data-label="Status" class="table-cell">
                  <ui-status [tone]="statusTone(purchase.status)">{{
                    statusLabel(purchase.status)
                  }}</ui-status>
                </td>
                <td class="table-cell">
                  <div class="flex justify-end gap-2">
                    @if (canApprove(purchase)) {
                      <button
                        type="button"
                        class="btn-primary min-h-9"
                        [disabled]="acting()"
                        (click)="confirm(purchase)"
                      >
                        Confirmar
                      </button>
                    }
                    <button type="button" class="btn-secondary min-h-9" (click)="open(purchase)">
                      Ver pedido
                    </button>
                  </div>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="8">
                  <ui-state
                    title="Nenhuma compra encontrada"
                    description="Ajuste os filtros para ver outras compras."
                  />
                </td>
              </tr>
            }
          </tbody>
        </table>
      </section>
    </app-finance-table>
    <ui-modal
      [dismissible]="!acting()"
      [open]="detailOpen()"
      [title]="selected() ? 'Pedido ' + selected()!.id.slice(0, 8) : 'Pedido'"
      [description]="selected()?.reseller?.companyName || 'Detalhes do pedido'"
      size="sheet"
      (closed)="close()"
    >
      @if (selected(); as purchase) {
        <dl class="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt class="eyebrow">Solicitante</dt>
            <dd class="mt-1">
              {{ selectedTransaction()?.payer?.name || purchase.reseller?.owner?.name || '—' }}
              <span class="block text-xs text-muted">{{
                selectedTransaction()?.payer?.email || purchase.reseller?.owner?.email
              }}</span>
            </dd>
          </div>
          <div>
            <dt class="eyebrow">Status do pagamento</dt>
            <dd class="mt-1">
              @if (selectedTransaction(); as payment) {
                <ui-status [tone]="paymentTone(payment.status)">{{
                  paymentLabel(payment.status)
                }}</ui-status>
              } @else {
                —
              }
            </dd>
          </div>
          <div>
            <dt class="eyebrow">Créditos</dt>
            <dd class="mt-1 tabular-nums">{{ purchase.creditAmount }}</dd>
          </div>
          <div>
            <dt class="eyebrow">Valor total</dt>
            <dd class="mt-1 tabular-nums">{{ purchase.totalCents / 100 | currency: 'BRL' }}</dd>
          </div>
          <div>
            <dt class="eyebrow">Preço unitário</dt>
            <dd class="mt-1 tabular-nums">
              {{ purchase.unitPriceCents / 100 | currency: 'BRL' }}
            </dd>
          </div>
          <div>
            <dt class="eyebrow">Meio de pagamento</dt>
            <dd class="mt-1">{{ paymentMethod(selectedTransaction()) }}</dd>
          </div>
          <div>
            <dt class="eyebrow">Criado em</dt>
            <dd class="mt-1 tabular-nums">{{ purchase.createdAt | date: 'dd/MM/yyyy HH:mm' }}</dd>
          </div>
          <div>
            <dt class="eyebrow">ID completo</dt>
            <dd class="mt-1 break-all font-mono text-xs">{{ purchase.id }}</dd>
          </div>
        </dl>

        @if (selectedTransaction(); as payment) {
          @if (payment.proofs?.length) {
            <h3 class="mt-6 text-sm font-semibold">Comprovantes</h3>
            <div class="mt-2 grid gap-2 sm:grid-cols-2">
              @for (proof of payment.proofs; track proof.id) {
                <button
                  type="button"
                  class="overflow-hidden rounded-md border border-border text-left transition-colors hover:border-border-strong"
                  (click)="openProof(payment, proof)"
                >
                  <span class="flex h-32 items-center justify-center bg-surface-subtle">
                    @if (proofPreviewUrls()[proof.id] && proof.mimeType.startsWith('image/')) {
                      <img
                        class="h-full w-full object-cover"
                        [src]="proofPreviewUrls()[proof.id]"
                        [alt]="proof.originalName"
                      />
                    } @else if (proof.mimeType === 'application/pdf') {
                      <svg lucideFileText class="size-8 text-muted" aria-hidden="true"></svg>
                    } @else {
                      <ui-loader size="sm" label="Carregando prévia" />
                    }
                  </span>
                  <span class="block space-y-1 p-3">
                    <span class="flex items-center justify-between gap-2">
                      <span class="text-xs text-muted">{{
                        proof.mimeType === 'application/pdf' ? 'PDF' : 'Imagem'
                      }}</span>
                      <ui-status [tone]="proofTone(proof)">{{ proofStatusLabel(proof) }}</ui-status>
                    </span>
                    <strong class="block truncate text-sm">{{ proof.originalName }}</strong>
                    <span class="block text-xs text-muted">{{
                      proof.createdAt | date: 'dd/MM/yyyy HH:mm'
                    }}</span>
                    @if (proof.reviewReason) {
                      <span class="block text-xs text-muted">{{ proof.reviewReason }}</span>
                    }
                  </span>
                </button>
              }
            </div>
          }

          <h3 class="mt-6 text-sm font-semibold">Histórico do pagamento</h3>
          <ol class="mt-2 space-y-3 border-l border-border pl-4">
            @for (event of payment.events; track event.id ?? $index) {
              <li>
                <strong class="text-sm">{{ eventLabel(event.type) }}</strong>
                <span class="block text-xs text-muted">{{
                  event.createdAt || event.occurredAt | date: 'dd/MM/yyyy HH:mm'
                }}</span>
                @if (event.reason) {
                  <p class="text-sm text-muted">{{ event.reason }}</p>
                }
              </li>
            }
          </ol>

          <h3 class="mt-6 text-sm font-semibold">Conversa com o comprador</h3>
          <div class="mt-2 max-h-72 space-y-3 overflow-y-auto rounded-md bg-surface-subtle p-3">
            @for (message of payment.messages ?? []; track message.id) {
              <article
                class="rounded-md bg-surface p-3 text-sm"
                [class.ml-8]="message.author.role !== 'SUPER_ADMIN'"
              >
                <div class="flex justify-between gap-3">
                  <strong>{{
                    message.author.role === 'SUPER_ADMIN'
                      ? 'Administrador'
                      : message.author.name || message.author.email
                  }}</strong>
                  <time class="text-xs text-muted">{{
                    message.createdAt | date: 'dd/MM/yyyy HH:mm'
                  }}</time>
                </div>
                <p class="mt-1 whitespace-pre-wrap">{{ message.message }}</p>
              </article>
            } @empty {
              <p class="text-sm text-muted">Nenhuma mensagem enviada.</p>
            }
          </div>
          <label for="ap-message" class="sr-only">Mensagem para o comprador</label>
          <textarea
            id="ap-message"
            class="form-input mt-3 min-h-24"
            [ngModel]="messageDraft()"
            (ngModelChange)="messageDraft.set($event)"
            maxlength="2000"
            placeholder="Ex.: envie um novo comprovante com melhor qualidade."
          ></textarea>
          <div class="mt-2 flex justify-end">
            <button
              type="button"
              class="btn-secondary"
              [disabled]="!messageDraft().trim() || sending()"
              [attr.aria-busy]="sending() || null"
              (click)="sendMessage()"
            >
              @if (sending()) {
                <ui-loader size="sm" />
              } @else {
                <svg lucideSend class="size-4" aria-hidden="true"></svg>
              }
              Enviar mensagem
            </button>
          </div>
        }
      }
      @if (selected() && canApprove(selected()!)) {
        <footer uiModalFooter class="ui-dialog__footer">
          <button
            type="button"
            class="btn-ghost text-danger"
            [disabled]="acting()"
            (click)="openCancel()"
          >
            Recusar pedido
          </button>
          <button
            type="button"
            class="btn-primary"
            [disabled]="acting()"
            [attr.aria-busy]="acting() || null"
            (click)="confirm(selected()!)"
          >
            @if (acting()) {
              <ui-loader size="sm" />
            }
            Confirmar pagamento
          </button>
        </footer>
      }
    </ui-modal>

    <ui-modal
      [dismissible]="!acting()"
      [open]="cancelOpen()"
      title="Recusar pedido"
      size="sm"
      (closed)="cancelOpen.set(false)"
    >
      <label for="ap-cancel-reason" class="form-label">
        Motivo <span class="text-danger" aria-hidden="true">*</span>
      </label>
      <textarea
        id="ap-cancel-reason"
        class="form-input"
        rows="3"
        required
        [ngModel]="cancelReason()"
        (ngModelChange)="cancelReason.set($event)"
        placeholder="A revenda verá este motivo"
      ></textarea>
      <footer uiModalFooter class="ui-dialog__footer">
        <button type="button" class="btn-ghost" (click)="cancelOpen.set(false)">Voltar</button>
        <button
          type="button"
          class="btn-danger"
          [disabled]="!cancelReason().trim() || acting()"
          [attr.aria-busy]="acting() || null"
          (click)="cancel()"
        >
          @if (acting()) {
            <ui-loader size="sm" />
          }
          Recusar pedido
        </button>
      </footer>
    </ui-modal>

    <ui-modal
      [open]="proofOpen()"
      [title]="proofName() || 'Comprovante'"
      size="xl"
      (closed)="closeProof()"
    >
      @if (proofUrl(); as url) {
        @if (proofMime().startsWith('image/')) {
          <img class="mx-auto max-h-[70vh] object-contain" [src]="url" [alt]="proofName()" />
        } @else {
          <iframe
            class="h-[70vh] w-full rounded-md border-0"
            [src]="proofSafeUrl()"
            title="Comprovante"
          ></iframe>
        }
      }
      <footer uiModalFooter class="ui-dialog__footer">
        @if (proofUrl(); as url) {
          <a class="btn-ghost" [href]="url" target="_blank" rel="noopener">
            <svg lucideExternalLink class="size-4" aria-hidden="true"></svg>
            Abrir original
          </a>
        }
        <button type="button" class="btn-secondary" (click)="closeProof()">Fechar</button>
      </footer>
    </ui-modal>
  `,
})
export class AdminCreditPurchasesPage {
  private readonly service = inject(ResellerCreditService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly dialog = inject(UiDialogService);
  private readonly notify = inject(NotificationService);
  private readonly reviewer =
    (inject(ImpersonationService).effectiveRole() ?? inject(AppStateService).userRole()) ===
    'SUPER_ADMIN';
  readonly list = new FinanceList<CreditPurchase, PurchaseResults>(
    '/admin/credit-purchases',
    {
      PENDING_PAYMENT: 'Aguardando pagamento',
      ...(this.reviewer ? { REVIEW: 'Comprovante em análise' } : {}),
      CONFIRMED: 'Confirmada',
      CANCELLED: 'Cancelada',
    },
    'Revenda, responsável ou ID',
  );
  readonly detailOpen = signal(false);
  readonly cancelOpen = signal(false);
  readonly cancelReason = signal('');
  readonly proofOpen = signal(false);
  readonly acting = signal(false);
  readonly sending = signal(false);
  protected readonly paymentLabel = paymentStatusLabel;
  protected readonly paymentTone = paymentStatusTone;
  protected readonly eventLabel = paymentEventLabel;
  readonly selected = signal<CreditPurchase | null>(null);
  readonly selectedTransaction = signal<PaymentTransaction | null>(null);
  readonly proofUrl = signal<string | null>(null);
  readonly proofSafeUrl = signal<SafeResourceUrl | null>(null);
  readonly proofName = signal('');
  readonly proofMime = signal('');
  readonly messageDraft = signal('');
  readonly proofPreviewUrls = signal<Record<string, string>>({});
  readonly metrics = computed<UiMetric[]>(() => {
    const data = this.list.data();
    if (!data) return [];
    return [
      { label: 'Pedidos', value: data.total },
      { label: 'Valor confirmado', value: money(data.confirmedCents) },
      { label: 'Créditos confirmados', value: data.confirmedCredits.toLocaleString('pt-BR') },
      {
        label: 'Aguardando pagamento',
        value: data.pending,
        tone: data.pending ? 'warning' : 'default',
      },
    ];
  });
  transactionFor(p: CreditPurchase) {
    return this.reviewer ? (p.paymentTransactions?.[0] ?? null) : null;
  }
  paymentMethod(t: NonNullable<CreditPurchase['paymentTransactions']>[number] | null): string {
    return t?.configuration?.policy?.displayName || t?.configuration?.name || '—';
  }
  statusLabel(status: CreditPurchase['status']): string {
    return {
      PENDING_PAYMENT: 'Aguardando pagamento',
      CONFIRMED: 'Confirmada',
      CANCELLED: 'Cancelada',
    }[status];
  }
  proofStatusLabel(proof: PaymentProof): string {
    if (proof.reviewReason?.startsWith('Substituído pelo pagador')) return 'Substituído';
    return (
      { SUBMITTED: 'Atual', APPROVED: 'Aprovado', REJECTED: 'Recusado' }[proof.status] ??
      proof.status
    );
  }
  proofTone(proof: PaymentProof): UiTone {
    if (proof.reviewReason?.startsWith('Substituído pelo pagador')) return 'warning';
    return (
      ({ SUBMITTED: 'info', APPROVED: 'success', REJECTED: 'danger' } as Record<string, UiTone>)[
        proof.status
      ] ?? 'neutral'
    );
  }
  statusTone(status: CreditPurchase['status']): UiTone {
    return ({ PENDING_PAYMENT: 'warning', CONFIRMED: 'success', CANCELLED: 'neutral' } as const)[
      status
    ];
  }
  open(p: CreditPurchase): void {
    this.selected.set(p);
    this.selectedTransaction.set(null);
    this.proofPreviewUrls.set({});
    this.messageDraft.set('');
    this.detailOpen.set(true);
    const summary = this.transactionFor(p);
    if (!summary) return;
    this.service.getPaymentTransaction(summary.id).subscribe({
      next: (t) => {
        if (this.selected()?.id !== p.id) return;
        this.selectedTransaction.set(t);
        this.loadProofPreviews(t);
      },
      error: (e: Error) => this.notify.error(e.message),
    });
  }
  /** Os dados ficam montados durante a animação de saída; open() os reinicia. */
  close(): void {
    this.detailOpen.set(false);
  }
  canApprove(purchase: CreditPurchase): boolean {
    const transaction = this.transactionOf(purchase);
    return (
      this.reviewer &&
      purchase.status === 'PENDING_PAYMENT' &&
      transaction?.status === 'AWAITING_REVIEW'
    );
  }
  confirm(purchase: CreditPurchase): void {
    if (this.acting() || !this.canApprove(purchase)) return;
    this.dialog
      .confirm({
        title: 'Confirmar pagamento?',
        description: `${purchase.creditAmount} créditos serão liberados para ${
          purchase.reseller?.companyName || 'a revenda'
        }.`,
        confirmLabel: 'Confirmar pagamento',
      })
      .subscribe((confirmed) => {
        if (confirmed) this.doConfirm(purchase);
      });
  }
  /** A transação carregada no painel só vale para o pedido dela; senão usa o resumo da lista. */
  private transactionOf(purchase: CreditPurchase) {
    const loaded = this.selectedTransaction();
    return loaded && loaded.creditPurchaseId === purchase.id
      ? loaded
      : this.transactionFor(purchase);
  }
  private doConfirm(purchase: CreditPurchase): void {
    const transaction = this.transactionOf(purchase);
    if (this.acting() || !transaction || !this.canApprove(purchase)) return;
    this.acting.set(true);
    this.service.approvePaymentTransaction(transaction.id).subscribe({
      next: () => {
        this.acting.set(false);
        this.close();
        this.notify.success('Pagamento confirmado e créditos liberados.');
        this.list.load();
      },
      error: (e: Error) => {
        this.acting.set(false);
        this.notify.error(e.message || 'Não foi possível confirmar o pagamento.');
      },
    });
  }
  openCancel(): void {
    this.cancelReason.set('');
    this.cancelOpen.set(true);
  }
  cancel(): void {
    const purchase = this.selected();
    const reason = this.cancelReason().trim();
    if (!purchase || !reason || this.acting() || !this.canApprove(purchase)) return;
    const transaction = this.transactionOf(purchase);
    if (!transaction) return;
    this.acting.set(true);
    this.service.rejectPaymentTransaction(transaction.id, reason).subscribe({
      next: () => {
        this.acting.set(false);
        this.cancelOpen.set(false);
        this.close();
        this.notify.success('Pedido recusado.');
        this.list.load();
      },
      error: (e: Error) => {
        this.acting.set(false);
        this.notify.error(e.message || 'Não foi possível recusar o pedido.');
      },
    });
  }
  openProof(t: PaymentTransaction, p: PaymentProof): void {
    this.service.getPaymentProofUrl(t.id, p.id).subscribe({
      next: (url) => {
        this.proofUrl.set(url);
        this.proofSafeUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(url));
        this.proofName.set(p.originalName);
        this.proofMime.set(p.mimeType);
        this.proofOpen.set(true);
      },
      error: (e: Error) => this.notify.error(e.message),
    });
  }
  closeProof(): void {
    this.proofOpen.set(false);
  }
  sendMessage(): void {
    const transaction = this.selectedTransaction();
    const message = this.messageDraft().trim();
    if (!transaction || !message || this.sending()) return;
    this.sending.set(true);
    this.service.sendPaymentMessage(transaction.id, message).subscribe({
      next: (updated) => {
        this.sending.set(false);
        this.selectedTransaction.set(updated);
        this.messageDraft.set('');
      },
      error: (e: Error) => {
        this.sending.set(false);
        this.notify.error(e.message || 'Não foi possível enviar a mensagem.');
      },
    });
  }
  private loadProofPreviews(transaction: PaymentTransaction): void {
    this.proofPreviewUrls.set({});
    for (const proof of transaction.proofs ?? []) {
      if (!proof.mimeType.startsWith('image/')) continue;
      this.service.getPaymentProofUrl(transaction.id, proof.id).subscribe({
        next: (url) => this.proofPreviewUrls.update((urls) => ({ ...urls, [proof.id]: url })),
        error: () => undefined,
      });
    }
  }
  exportCsv(): void {
    this.list.exportCsv(
      'compras-creditos',
      [
        'Pedido',
        'Data',
        'Revenda',
        'Responsável',
        'E-mail',
        'Créditos',
        'Valor',
        'Pagamento',
        'Status',
      ],
      (p) => [
        p.id,
        p.createdAt,
        p.reseller?.companyName ?? '',
        p.reseller?.owner?.name ?? '',
        p.reseller?.owner?.email ?? '',
        String(p.creditAmount),
        (p.totalCents / 100).toFixed(2),
        this.paymentMethod(this.transactionFor(p)),
        p.status,
      ],
    );
  }
}
