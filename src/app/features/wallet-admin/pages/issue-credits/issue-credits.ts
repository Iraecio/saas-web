import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { WalletAdminService } from '../../services/wallet-admin';
import { CreditType, CreditOriginType } from '../../../../core/models/wallet.model';
import { User } from '../../../../core/models/user.model';
import { NotificationService } from '../../../../core/services/notification';
import { AccessPolicyService } from '../../../../core/services/access-policy';

@Component({
  selector: 'app-issue-credits',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink],
  template: ` @if (recipient(); as user) {
      <form [formGroup]="form" (ngSubmit)="issue()" class="space-y-5">
        <div class="rounded-lg bg-surface-subtle p-4 text-sm break-all">
          <p class="eyebrow">Destinatário</p>
          <strong>{{ user.name || user.email }}</strong>
          <p class="text-muted">{{ user.email }}</p>
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <label class="form-label"
            >Quantidade<input
              type="number"
              class="form-input mt-1"
              formControlName="amount"
              min="1"
              max="1000"
              step="1"
          /></label>
          <label class="form-label"
            >Tipo<select class="form-input mt-1" formControlName="type">
              <option value="PAID">Pago</option>
              <option value="PROMOTIONAL">Promocional</option>
              <option value="EARNED">Ganho</option>
              <option value="BONUS">Bônus</option>
            </select></label
          >
          <label class="form-label"
            >Origem<select class="form-input mt-1" formControlName="originType">
              <option value="PURCHASE">Compra</option>
              <option value="SERVICE_PAYMENT">Serviço</option>
              <option value="ADJUSTMENT">Ajuste</option>
              <option value="PROMOTION">Promoção</option>
              <option value="BONUS">Bônus</option>
            </select></label
          >
          <label class="form-label"
            >Validade em dias (opcional)<input
              type="number"
              class="form-input mt-1"
              formControlName="expiresInDays"
              placeholder="Sem vencimento"
              min="1"
              max="365"
          /></label>
          <label class="form-label"
            >Valor unitário (centavos)<input
              class="form-input mt-1"
              type="number"
              formControlName="valueCents"
              min="1"
          /></label>
          <label class="form-label"
            >Custo unitário (centavos)<input
              class="form-input mt-1"
              type="number"
              formControlName="costCents"
              min="0"
          /></label>
        </div>
        <label class="form-label"
          >Observação (opcional)<textarea
            class="form-input mt-1"
            rows="2"
            maxlength="500"
            formControlName="note"
          ></textarea>
        </label>
        @if (form.invalid && form.dirty) {
          <p class="text-sm text-danger">
            Use números inteiros, de 1 a 1.000 créditos, valor positivo, custo não negativo e
            validade de 1 a 365 dias.
          </p>
        }
        @if (error()) {
          <p class="alert alert-danger" role="alert">{{ error() }}</p>
        }
        <button class="btn-primary w-full" type="submit" [disabled]="form.invalid || busy()">
          {{ busy() ? 'Emitindo…' : 'Confirmar emissão' }}
        </button>
      </form>
    } @else {
      <div class="mx-auto max-w-2xl space-y-5 py-6">
        <section class="card space-y-3">
          <h2 class="text-lg font-semibold">Emitir créditos</h2>
          <p class="text-sm text-muted">
            Selecione a conta em Usuários e abra a aba Carteira para conferir o destinatário antes
            da emissão.
          </p>
          <a routerLink="/admin/users" class="btn-secondary">Selecionar usuário</a>
        </section>
        @if (!policy.blockedByPolicy('WalletController.cancelCredits')) {
          <form [formGroup]="cancelForm" (ngSubmit)="cancel()" class="card space-y-4">
            <h2 class="text-lg font-semibold">Cancelar crédito</h2>
            <label class="form-label"
              >ID do crédito<input class="form-input mt-1" formControlName="creditId"
            /></label>
            <label class="form-label"
              >Motivo<input class="form-input mt-1" formControlName="reason"
            /></label>
            @if (error()) {
              <p class="alert alert-danger" role="alert">{{ error() }}</p>
            }
            <button class="btn-danger" type="submit" [disabled]="cancelForm.invalid || busy()">
              {{ busy() ? 'Cancelando…' : 'Cancelar crédito' }}
            </button>
          </form>
        }
      </div>
    }`,
})
export class IssueCreditsPage {
  private readonly service = inject(WalletAdminService);
  private readonly fb = inject(FormBuilder);
  private readonly destroy = inject(DestroyRef);
  private readonly notify = inject(NotificationService);
  readonly policy = inject(AccessPolicyService);
  readonly recipient = input<User>();
  readonly issued = output<void>();
  readonly busy = signal(false);
  readonly error = signal('');
  private readonly integer = Validators.pattern(/^\d+$/);
  readonly form = this.fb.nonNullable.group({
    amount: [1, [Validators.required, this.integer, Validators.min(1), Validators.max(1000)]],
    type: ['PAID' as CreditType, Validators.required],
    originType: ['PURCHASE' as CreditOriginType, Validators.required],
    expiresInDays: [null as number | null, [this.integer, Validators.min(1), Validators.max(365)]],
    valueCents: [1, [Validators.required, this.integer, Validators.min(1)]],
    costCents: [0, [Validators.required, this.integer]],
    note: ['', Validators.maxLength(500)],
  });
  readonly cancelForm = this.fb.nonNullable.group({
    creditId: ['', [Validators.required, Validators.pattern(/\S/)]],
    reason: ['', [Validators.required, Validators.pattern(/\S/)]],
  });
  issue() {
    const user = this.recipient();
    if (
      !user?.id ||
      !user.isActive ||
      this.form.invalid ||
      this.busy() ||
      this.policy.blockedByPolicy('WalletController.issueCredits')
    )
      return;
    const { note, expiresInDays, ...fields } = this.form.getRawValue();
    this.busy.set(true);
    this.error.set('');
    this.service
      .issueCredits({
        ...fields,
        toUserId: user.id,
        expiresInDays: expiresInDays ?? undefined,
        metadata: note.trim() ? { description: note.trim() } : undefined,
      })
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.notify.success('Créditos emitidos para ' + user.email + '.');
          this.issued.emit();
        },
        error: (e) => this.error.set(e.message || 'Não foi possível emitir créditos.'),
      });
  }
  cancel() {
    if (
      this.recipient() ||
      this.cancelForm.invalid ||
      this.busy() ||
      this.policy.blockedByPolicy('WalletController.cancelCredits')
    )
      return;
    const { creditId, reason } = this.cancelForm.getRawValue();
    this.busy.set(true);
    this.error.set('');
    this.service
      .cancelCredits({ creditIds: [creditId.trim()], reason: reason.trim() })
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.notify.success('Crédito cancelado.');
          this.cancelForm.reset();
        },
        error: (e) => this.error.set(e.message || 'Não foi possível cancelar o crédito.'),
      });
  }
}
