import { DatePipe, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { filter, finalize, of, switchMap } from 'rxjs';
import { ApiService } from '../../../../core/services/api';
import { AccessPolicyService } from '../../../../core/services/access-policy';
import { NotificationService } from '../../../../core/services/notification';
import { UiDialogService } from '../../../../shared/ui/dialog/dialog';
import { Member } from './models';

interface Status {
  confirmed?: boolean | null;
  pending: null | {
    id: string;
    newEmail: string;
    manual: boolean;
    expiresAt: string;
    oldConfirmed: boolean;
    newConfirmed: boolean;
    state: 'WAITING' | 'SYNC' | 'DONE';
  };
}
@Component({
  selector: 'app-account-email',
  imports: [FormsModule, DatePipe, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ` <section class="space-y-3 border-t border-border pt-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h2 class="font-semibold">E-mail de acesso</h2>
      <button type="button" class="btn-secondary" (click)="load()" [disabled]="busy()">
        Atualizar situação
      </button>
    </div>
    @if (busy()) {
      <p class="text-muted text-sm" role="status">Processando…</p>
    }
    @if (error()) {
      <p role="alert" class="text-danger text-sm">{{ error() }}</p>
    }
    @if (status(); as s) {
      @if (!platform()) {
        @if (s.confirmed === false) {
          <p class="text-sm text-muted">
            Aguardando confirmação de {{ member().email }}. Confira também o lixo eletrônico e a aba
            Outros. O reenvio pode invalidar o link anterior.
          </p>
          @if (allowed('resend')) {
            <button type="button" class="btn-secondary" [disabled]="busy()" (click)="act('resend')">
              Reenviar confirmação de cadastro
            </button>
          }
        } @else if (s.confirmed === true) {
          <p class="text-sm text-success">E-mail confirmado</p>
        } @else {
          <p class="text-sm text-muted">Não foi possível verificar o e-mail no provedor.</p>
        }
      }
      @if (s.pending; as p) {
        <div class="rounded-lg bg-surface border border-border p-4 space-y-2 text-sm">
          <p class="break-all">
            Novo endereço: <strong>{{ p.newEmail }}</strong>
          </p>
          @if (p.state === 'WAITING') {
            <p>
              {{ p.manual ? 'Identidade pelo superadmin' : 'E-mail atual' }}:
              {{ p.oldConfirmed ? 'confirmado' : 'pendente' }} · Novo e-mail:
              {{ p.newConfirmed ? 'confirmado' : 'pendente' }}
            </p>
            <p>
              Expira em {{ p.expiresAt | date: 'dd/MM/yyyy HH:mm' }}. O login atual continua válido
              até a conclusão.
            </p>
          } @else {
            <p>
              {{
                p.state === 'SYNC'
                  ? 'Confirmações registradas. Sincronização pendente.'
                  : 'Login atualizado. Aviso de conclusão pendente.'
              }}
            </p>
          }
        </div>
        @if (allowed('manage')) {
          <ng-container [ngTemplateOutlet]="audit" />
          <div class="flex flex-wrap gap-3">
            @if (p.state === 'WAITING') {
              @if (platform() && p.manual && !p.oldConfirmed) {
                <button
                  type="button"
                  class="btn-primary"
                  [disabled]="disabled()"
                  (click)="act('verify')"
                >
                  Registrar verificação de identidade
                </button>
              }
              <button
                type="button"
                class="btn-secondary"
                [disabled]="disabled()"
                (click)="act('cancel')"
              >
                Cancelar solicitação
              </button>
            } @else {
              <button
                type="button"
                class="btn-primary"
                [disabled]="disabled()"
                (click)="act('retry')"
              >
                {{ p.state === 'SYNC' ? 'Repetir sincronização' : 'Reenviar avisos' }}
              </button>
            }
          </div>
        }
      } @else if (!platform() && allowed('request')) {
        <details class="space-y-3">
          <summary class="cursor-pointer font-semibold text-brand text-sm">
            Solicitar troca de e-mail
          </summary>
          <p class="text-sm text-muted">
            O titular precisa confirmar nos dois endereços em até uma hora. A troca encerra as
            sessões no painel.
          </p>
          <label class="block"
            ><span class="form-label">Novo e-mail</span>
            <input
              class="form-input w-full"
              type="email"
              email
              required
              maxlength="254"
              [(ngModel)]="address"
              #mail="ngModel"
              [disabled]="busy()"
              autocomplete="off"
          /></label>
          <label class="flex items-start gap-2 text-sm"
            ><input class="mt-1" type="checkbox" [(ngModel)]="manual" [disabled]="busy()" />Sem
            acesso ao e-mail atual: encaminhar ao superadmin para verificar a identidade. O novo
            e-mail ainda precisa ser confirmado.</label
          >
          <ng-container [ngTemplateOutlet]="audit" />
          <button
            type="button"
            class="btn-primary"
            [disabled]="
              disabled() ||
              mail.invalid ||
              address.trim().toLowerCase() === member().email.toLowerCase()
            "
            (click)="act('request')"
          >
            Solicitar troca
          </button>
        </details>
      } @else if (platform()) {
        <p class="text-sm text-muted">Nenhuma troca pendente.</p>
      }
    }
    <ng-template #audit
      ><label class="block"
        ><span class="form-label">Motivo ou referência do atendimento</span
        ><input
          class="form-input w-full"
          [(ngModel)]="reason"
          [disabled]="busy()"
          maxlength="250"
          placeholder="Sem documentos, senhas ou códigos" /></label
    ></ng-template>
  </section>`,
})
export class AccountEmail {
  readonly member = input.required<Member>();
  readonly platform = input.required<boolean>();
  readonly updated = output<void>();
  private api = inject(ApiService);
  private destroy = inject(DestroyRef);
  private policy = inject(AccessPolicyService);
  private notify = inject(NotificationService);
  private dialog = inject(UiDialogService);
  readonly busy = signal(false);
  readonly status = signal<Status | null>(null);
  readonly error = signal('');
  address = '';
  manual = false;
  reason = '';
  allowed(action: string) {
    return !this.policy.blockedByPolicy('NetworkEmailController.' + action);
  }
  disabled() {
    return this.busy() || this.reason.trim().length < 5;
  }
  private path() {
    return '/network-email/' + encodeURIComponent(this.member().id);
  }
  ngOnInit() {
    this.load();
  }
  load() {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.api
      .get<Status>(this.path())
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: (s) => this.status.set(s),
        error: (e: Error) => this.error.set(e.message),
      });
  }
  act(action: 'request' | 'resend' | 'cancel' | 'verify' | 'retry') {
    if (this.busy() || (action !== 'resend' && this.disabled())) return;
    const pending = this.status()?.pending;
    const reason = this.reason.trim(),
      newEmail = this.address.trim().toLowerCase();
    const endpoint = action === 'request' || action === 'resend' ? action : 'manage';
    const body =
      action === 'request'
        ? { reason, newEmail, manual: this.manual }
        : action === 'resend'
          ? {}
          : { reason, id: pending?.id, operation: action };
    this.busy.set(true);
    this.error.set('');
    const confirm =
      action === 'resend' || action === 'retry'
        ? of(true)
        : this.dialog.confirm({
            title:
              action === 'verify'
                ? 'Identidade verificada fora do painel?'
                : action === 'cancel'
                  ? 'Cancelar esta troca?'
                  : 'Solicitar alteração do login?',
            description:
              action === 'verify'
                ? 'Confirme apenas após verificar a identidade do titular por um canal independente e registrar a referência do atendimento. Isso substitui a confirmação do endereço antigo.'
                : action === 'cancel'
                  ? 'Os links serão invalidados.'
                  : this.member().email +
                    ' → ' +
                    newEmail +
                    (this.manual
                      ? ' · Revisão pelo superadmin.'
                      : ' · Confirmação nos dois endereços.'),
            confirmLabel: action === 'verify' ? 'Verifiquei a identidade' : 'Confirmar',
          });
    confirm
      .pipe(
        filter(Boolean),
        switchMap(() => this.api.post<{ state?: string }>(this.path() + '/' + endpoint, body)),
        takeUntilDestroyed(this.destroy),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: (r) => {
          this.notify.success(
            action === 'resend'
              ? 'Envio solicitado ao provedor.'
              : action === 'cancel'
                ? 'Solicitação cancelada.'
                : action === 'request'
                  ? 'Troca solicitada. Aguardando confirmações.'
                  : r.state === 'WAITING'
                    ? 'Verificação registrada. Aguardando o novo e-mail.'
                    : r.state === 'NOTICE_PENDING'
                      ? 'Login atualizado. Avisos pendentes.'
                      : 'Troca concluída.',
          );
          this.updated.emit();
        },
        error: (e: Error) =>
          this.error.set(e.message || 'Não foi possível concluir. Atualize a situação.'),
      });
  }
}
