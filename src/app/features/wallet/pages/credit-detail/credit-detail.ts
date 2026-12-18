import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe, DecimalPipe } from '@angular/common';
import { WalletService } from '../../services/wallet';
import { CreditWithContext, CreditEvent, Dispute } from '../../../../core/models/wallet.model';
import { LucideArrowLeft, LucideCircleCheck } from '@lucide/angular';

@Component({
  selector: 'app-credit-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    ReactiveFormsModule,
    DatePipe,
    DecimalPipe,
    LucideArrowLeft,
    LucideCircleCheck,
  ],
  template: `
    <div class="p-6 max-w-3xl mx-auto space-y-6">
      <header class="flex items-center gap-4">
        <a routerLink="../" class="back-link"
          ><svg lucideArrowLeft class="size-4" aria-hidden="true"></svg>Voltar</a
        >
        <h1 class="text-3xl font-bold text-foreground">Detalhe do Crédito</h1>
      </header>

      @if (loading()) {
        <div class="flex justify-center py-12">
          <div
            class="w-8 h-8 border-2 border-border-strong border-t-transparent rounded-full animate-spin"
          ></div>
        </div>
      } @else if (credit()) {
        <!-- Info do crédito -->
        <section class="bg-surface rounded-xl border border-border p-6 grid grid-cols-2 gap-4">
          <div>
            <p class="text-xs text-muted">Valor</p>
            <p class="text-2xl font-bold text-foreground">
              {{ credit()!.valueCents / 100 | number: '1.2-2' }}
            </p>
          </div>
          <div>
            <p class="text-xs text-muted">Status</p>
            <span
              class="text-sm font-medium px-2 py-0.5 rounded-full"
              [class]="statusBadge(credit()!.status)"
            >
              {{ credit()!.status }}
            </span>
          </div>
          <div>
            <p class="text-xs text-muted">Tipo</p>
            <p class="text-sm font-medium text-foreground">
              {{ credit()!.networkOnly ? 'Particular da revenda' : 'Global' }}
            </p>
          </div>
          <div>
            <p class="text-xs text-muted">Origem</p>
            <p class="text-sm font-medium text-foreground">
              {{ credit()!.originType }}
            </p>
          </div>
          <div>
            <p class="text-xs text-muted">Criado em</p>
            <p class="text-sm text-foreground">
              {{ credit()!.issuedAt | date: 'dd/MM/yyyy HH:mm' }}
            </p>
          </div>
          @if (credit()!.expiresAt) {
            <div>
              <p class="text-xs text-muted">Expira em</p>
              <p class="text-sm text-foreground">
                {{ credit()!.expiresAt | date: 'dd/MM/yyyy' }}
              </p>
            </div>
          }
        </section>

        <!-- Linha do tempo de eventos -->
        <section class="bg-surface rounded-xl border border-border p-6">
          <h2 class="text-lg font-semibold mb-4 text-foreground">Histórico de Eventos</h2>
          @if (credit()!.events.length === 0) {
            <p class="text-sm text-muted text-center py-4">Nenhum evento registrado.</p>
          } @else {
            <div class="relative pl-4 border-l-2 border-border space-y-4">
              @for (event of credit()!.events; track event.id) {
                <div class="relative">
                  <div
                    class="absolute -left-[1.4rem] w-3 h-3 rounded-full bg-border-strong top-0.5"
                  ></div>
                  <p class="text-sm font-medium text-foreground">
                    {{ event.eventType }}
                  </p>
                  @if (event.note) {
                    <p class="text-xs text-muted mt-0.5">{{ event.note }}</p>
                  }
                  @if (event.amount != null) {
                    <p class="text-xs text-muted">Valor: {{ event.amount | number: '1.2-2' }}</p>
                  }
                  <p class="text-xs text-muted mt-0.5">
                    {{ event.createdAt | date: 'dd/MM/yyyy HH:mm' }}
                  </p>
                </div>
              }
            </div>
          }
        </section>

        <!-- Disputas -->
        <section class="bg-surface rounded-xl border border-border p-6 space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="text-lg font-semibold text-foreground">Disputas</h2>
            <button
              (click)="showDisputeForm.set(!showDisputeForm())"
              class="text-sm px-3 py-1.5 bg-danger-subtle text-danger rounded-lg hover:bg-danger-subtle transition-colors"
            >
              + Reportar disputa
            </button>
          </div>

          @if (showDisputeForm()) {
            <form
              [formGroup]="disputeForm"
              (ngSubmit)="submitDispute()"
              class="space-y-3 p-4 bg-surface-subtle rounded-lg"
            >
              <div>
                <label class="block text-sm font-medium text-foreground mb-1">Motivo</label>
                <textarea
                  formControlName="reason"
                  rows="3"
                  class="form-input w-full text-sm"
                  placeholder="Descreva o motivo da disputa..."
                ></textarea>
              </div>
              @if (disputeError()) {
                <p class="text-sm text-danger">{{ disputeError() }}</p>
              }
              <div class="flex justify-end gap-2">
                <button
                  type="button"
                  (click)="showDisputeForm.set(false)"
                  class="px-3 py-1.5 text-sm text-muted hover:text-foreground"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  [disabled]="disputeForm.invalid || submittingDispute()"
                  class="px-3 py-1.5 text-sm bg-danger text-surface rounded-lg disabled:opacity-50 hover:bg-danger-hover transition-colors"
                >
                  {{ submittingDispute() ? 'Enviando...' : 'Reportar' }}
                </button>
              </div>
            </form>
          }

          @if (credit()!.disputes.length === 0 && !showDisputeForm()) {
            <p class="text-sm text-muted text-center py-2">Nenhuma disputa registrada.</p>
          } @else {
            @for (dispute of credit()!.disputes; track dispute.id) {
              <div class="p-3 bg-surface-subtle rounded-lg text-sm space-y-1">
                <div class="flex items-center justify-between">
                  <span class="font-medium text-foreground">{{ dispute.reason }}</span>
                  <span class="text-xs px-2 py-0.5 rounded-full bg-danger-subtle text-danger">
                    {{ dispute.status }}
                  </span>
                </div>
                @if (dispute.investigationNotes) {
                  <p class="text-xs text-muted">Notas: {{ dispute.investigationNotes }}</p>
                }
                <p class="text-xs text-muted">{{ dispute.createdAt | date: 'dd/MM/yyyy' }}</p>
              </div>
            }
          }
        </section>

        @if (credit()!.networkOnly) {
          <p class="text-sm text-muted">
            Crédito exclusivo para profissionais particulares da revenda emissora, sem reembolso em
            dinheiro.
          </p>
        } @else {
          <section class="bg-surface rounded-xl border border-border p-6 space-y-4">
            <div class="flex items-center justify-between">
              <h2 class="text-lg font-semibold text-foreground">Reembolso</h2>
              <button
                (click)="showRefundForm.set(!showRefundForm())"
                class="text-sm px-3 py-1.5 bg-warning-subtle text-warning rounded-lg hover:bg-warning-subtle transition-colors"
              >
                Solicitar reembolso
              </button>
            </div>

            @if (showRefundForm()) {
              <form
                [formGroup]="refundForm"
                (ngSubmit)="submitRefund()"
                class="space-y-3 p-4 bg-surface-subtle rounded-lg"
              >
                <div>
                  <label class="block text-sm font-medium text-foreground mb-1"
                    >Justificativa *</label
                  >
                  <textarea
                    formControlName="reason"
                    rows="3"
                    class="form-input w-full text-sm"
                    placeholder="Justifique sua solicitação de reembolso..."
                  ></textarea>
                </div>
                <div>
                  <label class="block text-sm font-medium text-foreground mb-1"
                    >Observações (opcional)</label
                  >
                  <input type="text" formControlName="note" class="form-input w-full text-sm" />
                </div>
                @if (refundSuccess()) {
                  <p class="alert alert-success" role="status">
                    <svg
                      lucideCircleCheck
                      class="mt-0.5 size-4 shrink-0 text-success"
                      aria-hidden="true"
                    ></svg>
                    <span>Reembolso solicitado com sucesso.</span>
                  </p>
                }
                @if (refundError()) {
                  <p class="text-sm text-danger">{{ refundError() }}</p>
                }
                <div class="flex justify-end gap-2">
                  <button
                    type="button"
                    (click)="showRefundForm.set(false)"
                    class="px-3 py-1.5 text-sm text-muted"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    [disabled]="refundForm.invalid || submittingRefund()"
                    class="px-3 py-1.5 text-sm bg-warning text-surface rounded-lg disabled:opacity-50 hover:bg-warning transition-colors"
                  >
                    {{ submittingRefund() ? 'Enviando...' : 'Solicitar' }}
                  </button>
                </div>
              </form>
            }
          </section>
        }
      }
    </div>
  `,
})
export class CreditDetailPage implements OnInit {
  private readonly walletService = inject(WalletService);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly credit = signal<CreditWithContext | null>(null);
  readonly loading = signal(true);
  readonly showDisputeForm = signal(false);
  readonly showRefundForm = signal(false);
  readonly submittingDispute = signal(false);
  readonly submittingRefund = signal(false);
  readonly disputeError = signal<string | undefined>(undefined);
  readonly refundError = signal<string | undefined>(undefined);
  readonly refundSuccess = signal(false);

  readonly disputeForm = this.fb.nonNullable.group({
    reason: ['', Validators.required],
  });

  readonly refundForm = this.fb.nonNullable.group({
    reason: ['', Validators.required],
    note: [''],
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    this.walletService
      .getCreditWithContext(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (c) => {
          this.credit.set(c);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  submitDispute(): void {
    const credit = this.credit();
    if (!credit || this.disputeForm.invalid) return;
    this.submittingDispute.set(true);
    this.disputeError.set(undefined);

    this.walletService
      .reportDispute(credit.id, { reason: this.disputeForm.getRawValue().reason })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.submittingDispute.set(false);
          this.showDisputeForm.set(false);
          this.disputeForm.reset();
        },
        error: (err: Error) => {
          this.submittingDispute.set(false);
          this.disputeError.set(err.message ?? 'Erro ao reportar disputa');
        },
      });
  }

  submitRefund(): void {
    const credit = this.credit();
    if (!credit || this.refundForm.invalid) return;
    this.submittingRefund.set(true);
    this.refundError.set(undefined);
    this.refundSuccess.set(false);

    const { reason, note } = this.refundForm.getRawValue();
    this.walletService
      .requestRefund(credit.id, { reason, note: note || undefined })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.submittingRefund.set(false);
          this.refundSuccess.set(true);
          this.refundForm.reset();
        },
        error: (err: Error) => {
          this.submittingRefund.set(false);
          this.refundError.set(err.message ?? 'Erro ao solicitar reembolso');
        },
      });
  }

  statusBadge(status: string): string {
    const map: Record<string, string> = {
      AVAILABLE: 'bg-success-subtle text-success',
      FROZEN: 'bg-brand-subtle text-brand',
      SPENT: 'bg-surface-subtle text-muted',
      CANCELLED: 'bg-danger-subtle text-danger',
      REFUNDED: 'bg-warning-subtle text-warning',
      EXPIRED: 'bg-surface-subtle text-muted',
    };
    return map[status] ?? 'bg-surface-subtle text-foreground';
  }
}
