import { DatePipe, DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { filter, finalize, switchMap } from 'rxjs';
import { ApiService } from '../../../../core/services/api';
import { UiDialogService } from '../../../../shared/ui/dialog/dialog';
import { Member } from './models';

interface Summary {
  available: number;
  reserved: number;
  history: {
    id: string;
    amount: number;
    networkOnly: boolean;
    createdAt: string;
    reason: string;
  }[];
}
@Component({
  selector: 'app-client-credits',
  imports: [FormsModule, DatePipe, DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
      <form class="space-y-5" (ngSubmit)="submit()">
        <header>
          <h2 class="text-lg font-semibold">Adicionar créditos</h2>
          <p class="text-sm text-muted">
            Para {{ client().name || client().email }} · Esta operação não registra uma venda.
          </p>
        </header>
        @if (loading()) {
          <p role="status">Consultando estoque…</p>
        }
        @if (error()) {
          <p class="text-sm text-danger" role="alert">{{ error() }}</p>
        }
        @if (success()) {
          <p class="text-sm text-success" role="status">{{ success() }}</p>
        }
        @if (summary(); as stock) {
          <fieldset class="space-y-3" [disabled]="busy() || loading()">
            <legend class="form-label">Origem dos créditos</legend>
            <label
              class="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-4"
              [class.border-brand]="kind === 'PARTICULAR'"
            >
              <input type="radio" class="mt-1" name="kind" [(ngModel)]="kind" value="PARTICULAR" />
              <span
                ><strong class="block">Emitir particulares</strong>
                <span class="text-sm text-muted"
                  >Uso exclusivo com profissionais da sua revenda. Não consome estoque global.</span
                >
              </span>
            </label>
            <label
              class="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-4"
              [class.border-brand]="kind === 'GLOBAL'"
            >
              <input type="radio" class="mt-1" name="kind" [(ngModel)]="kind" value="GLOBAL" />
              <span
                ><strong class="block">Transferir globais</strong>
                <span class="text-sm text-muted"
                  >Somente para profissionais globais. Do seu estoque:
                  {{ stock.available | number }} disponíveis ·
                  {{ stock.reserved | number }} reservados. Sem compra automática.</span
                >
              </span>
            </label>
            <label class="block"
              ><span class="form-label">Quantidade</span>
              <input
                name="amount"
                type="number"
                class="form-input w-full"
                min="1"
                step="1"
                [max]="limit()"
                required
                [(ngModel)]="amount"
              />
            </label>
            @if (kind === 'GLOBAL' && !stock.available) {
              <p class="text-sm text-danger">
                Sem estoque global disponível. Você ainda pode emitir créditos particulares.
              </p>
            } @else if (amount !== null && !validAmount()) {
              <p class="text-sm text-danger">
                Informe um número inteiro entre 1 e {{ limit() | number }}.
              </p>
            } @else if (kind === 'GLOBAL') {
              <p class="text-sm text-muted">
                Estoque disponível após a transferência:
                <b>{{ stock.available - (amount || 0) | number }}</b>
              </p>
            } @else {
              <p class="text-sm text-muted">Até 1.000 por emissão, sem necessidade de compra.</p>
            }
            <label class="block"
              ><span class="form-label">Motivo para auditoria</span>
              <input
                class="form-input w-full"
                name="reason"
                maxlength="250"
                minlength="5"
                required
                [(ngModel)]="reason"
                placeholder="Ex.: bônus de boas-vindas"
              />
            </label>
            <button
              type="submit"
              class="btn-primary"
              [disabled]="!validAmount() || reason.trim().length < 5 || busy()"
            >
              {{
                busy()
                  ? 'Processando…'
                  : kind === 'GLOBAL'
                    ? 'Transferir créditos globais'
                    : 'Emitir créditos particulares'
              }}
            </button>
          </fieldset>
        } @else if (!loading()) {
          <button type="button" class="btn-secondary" (click)="load()">Tentar novamente</button>
        }
      </form>
      <aside class="rounded-xl border border-border p-4">
        <h3 class="font-semibold">Últimas adições manuais</h3>
        @if (summary(); as stock) {
          @for (entry of stock.history; track entry.id) {
            <div class="mt-3 border-t border-border pt-3 text-sm">
              <p class="font-semibold">
                +{{ entry.amount | number }} · {{ entry.networkOnly ? 'Particulares' : 'Globais' }}
              </p>
              <p class="break-words">{{ entry.reason }}</p>
              <p class="text-xs text-muted">{{ entry.createdAt | date: 'dd/MM/yyyy HH:mm' }}</p>
            </div>
          } @empty {
            <p class="mt-2 text-sm text-muted">Nenhuma adição manual para este cliente.</p>
          }
          <button
            type="button"
            class="btn-secondary mt-4"
            [disabled]="busy() || loading()"
            (click)="load()"
          >
            Atualizar estoque
          </button>
        }
      </aside>
    </div>
  `,
})
export class ClientCredits {
  readonly client = input.required<Member>();
  private readonly api = inject(ApiService);
  private readonly dialog = inject(UiDialogService);
  private readonly destroyRef = inject(DestroyRef);
  readonly summary = signal<Summary | null>(null);
  readonly busy = signal(false);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  amount: number | null = null;
  reason = '';
  kind: 'PARTICULAR' | 'GLOBAL' = 'PARTICULAR';
  private pending?: { key: string; requestId: string };
  private path() {
    return '/reseller/credits/clients/' + encodeURIComponent(this.client().id);
  }
  ngOnInit() {
    this.load();
  }
  limit() {
    return this.kind === 'GLOBAL' ? (this.summary()?.available ?? 0) : 1000;
  }
  validAmount() {
    return (
      this.amount !== null &&
      Number.isSafeInteger(this.amount) &&
      this.amount > 0 &&
      this.amount <= this.limit()
    );
  }
  load() {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    this.api
      .get<Summary>(this.path())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (data) => this.summary.set(data),
        error: (e: Error) => {
          this.summary.set(null);
          this.error.set(e.message || 'Não foi possível consultar o estoque.');
        },
      });
  }
  submit() {
    const amount = this.amount,
      kind = this.kind,
      reason = this.reason.trim(),
      path = this.path();
    if (
      !this.summary() ||
      this.loading() ||
      this.busy() ||
      !this.validAmount() ||
      reason.length < 5
    )
      return;
    const global = kind === 'GLOBAL';
    const key = JSON.stringify([path, amount, kind, reason]);
    this.busy.set(true);
    this.success.set('');
    this.error.set('');
    this.dialog
      .confirm({
        title: global ? 'Transferir do estoque global?' : 'Emitir créditos particulares?',
        description: `${this.client().email} receberá ${amount} créditos ${global ? 'globais, descontados do seu estoque' : 'exclusivos da sua rede, sem descontar estoque'}.`,
        confirmLabel: global ? 'Confirmar transferência' : 'Confirmar emissão',
      })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          if (this.pending?.key !== key) this.pending = { key, requestId: crypto.randomUUID() };
          return this.api.post(path, { kind, amount, reason, requestId: this.pending.requestId });
        }),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.pending = undefined;
          this.amount = null;
          this.reason = '';
          this.success.set(
            `${amount} créditos ${global ? 'globais transferidos' : 'particulares emitidos'}.`,
          );
          this.load();
        },
        error: (e: Error) =>
          this.error.set(
            e.message ||
              'Não foi possível confirmar a operação. Consulte o histórico antes de tentar novamente.',
          ),
      });
  }
}
