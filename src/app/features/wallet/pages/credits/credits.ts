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
import { WalletService } from '../../services/wallet';
import { Credit, CreditStatus } from '../../../../core/models/wallet.model';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { LucideArrowLeft, LucideDynamicIcon } from '@lucide/angular';
import {
  CREDIT_STATUS_LABELS,
  CREDIT_TYPE_LABELS,
  creditOriginLabel,
  creditStatusLabel,
  creditStatusTone,
  creditTypeIcon,
  creditTypeLabel,
} from '../../../../core/models/credit-presentation';
import { UiLoaderComponent } from '../../../../shared/ui/loader/ui-loader';
import { UiPageHeaderComponent } from '../../../../shared/ui/page-header/ui-page-header';
import { UiStateComponent } from '../../../../shared/ui/state/ui-state';
import { UiStatusComponent } from '../../../../shared/ui/status/ui-status';

@Component({
  selector: 'app-credits-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    CurrencyPipe,
    DatePipe,
    LucideArrowLeft,
    LucideDynamicIcon,
    UiLoaderComponent,
    UiPageHeaderComponent,
    UiStateComponent,
    UiStatusComponent,
  ],
  template: `
    <div class="page-root mx-auto max-w-4xl space-y-6 p-6">
      <a routerLink="../" class="back-link">
        <svg lucideArrowLeft class="size-4" aria-hidden="true"></svg>Carteira
      </a>
      <ui-page-header title="Créditos" description="Histórico de créditos da sua carteira" />

      <div class="flex flex-wrap gap-3">
        <label class="sr-only" for="credits-status">Status</label>
        <select
          id="credits-status"
          [value]="statusFilter()"
          (change)="onStatusChange($event)"
          class="form-input w-auto"
        >
          <option value="">Todos os status</option>
          @for (option of statusOptions; track option.value) {
            <option [value]="option.value">{{ option.label }}</option>
          }
        </select>

        <label class="sr-only" for="credits-type">Tipo</label>
        <select
          id="credits-type"
          [value]="typeFilter()"
          (change)="onTypeChange($event)"
          class="form-input w-auto"
        >
          <option value="">Todos os tipos</option>
          @for (option of typeOptions; track option.value) {
            <option [value]="option.value">{{ option.label }}</option>
          }
        </select>
      </div>

      <section class="overflow-hidden rounded-xl border border-border bg-surface">
        @if (loading()) {
          <ui-state kind="loading" title="Carregando créditos" />
        } @else if (failed()) {
          <ui-state kind="error" title="Não foi possível carregar os créditos">
            <button type="button" class="btn-secondary" (click)="reload()">Tentar de novo</button>
          </ui-state>
        } @else if (credits().length === 0) {
          <ui-state
            title="Nenhum crédito encontrado"
            [description]="
              statusFilter() || typeFilter()
                ? 'Nenhum crédito corresponde aos filtros escolhidos.'
                : 'Os créditos comprados ou recebidos aparecem aqui.'
            "
          />
        } @else {
          <ul class="divide-y divide-border">
            @for (credit of credits(); track credit.id) {
              <li>
                <a
                  [routerLink]="[credit.id]"
                  class="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-surface-subtle"
                >
                  <span class="flex min-w-0 items-center gap-4">
                    <span
                      class="grid size-10 shrink-0 place-items-center rounded-full bg-surface-subtle text-muted"
                      aria-hidden="true"
                    >
                      <svg [lucideIcon]="typeIcon(credit.type)" class="size-4"></svg>
                    </span>
                    <span class="min-w-0">
                      <span class="block text-sm font-medium text-foreground">
                        {{ credit.networkOnly ? 'Particular da revenda' : typeLabel(credit.type) }}
                        · {{ originLabel(credit.originType) }}
                      </span>
                      <span class="mt-0.5 block text-xs text-muted tabular-nums">
                        {{ credit.issuedAt | date: 'dd/MM/yyyy' }}
                        @if (credit.expiresAt) {
                          · Expira em {{ credit.expiresAt | date: 'dd/MM/yyyy' }}
                        }
                      </span>
                    </span>
                  </span>
                  <span class="flex shrink-0 items-center gap-3">
                    <span
                      class="text-sm font-semibold tabular-nums"
                      [class.text-muted]="isInactive(credit.status)"
                    >
                      {{ credit.valueCents / 100 | currency: 'BRL' }}
                    </span>
                    <ui-status [tone]="statusTone(credit.status)">
                      {{ statusLabel(credit.status) }}
                    </ui-status>
                  </span>
                </a>
              </li>
            }
          </ul>

          @if (hasMore()) {
            <div class="border-t border-border px-5 py-4 text-center">
              <button
                type="button"
                class="btn-secondary"
                [disabled]="loadingMore()"
                [attr.aria-busy]="loadingMore() || null"
                (click)="loadMore()"
              >
                @if (loadingMore()) {
                  <ui-loader size="sm" />
                  Carregando…
                } @else {
                  Carregar mais
                }
              </button>
            </div>
          }
        }
      </section>
    </div>
  `,
})
export class CreditsListPage implements OnInit {
  private readonly walletService = inject(WalletService);
  private readonly destroyRef = inject(DestroyRef);

  readonly credits = signal<Credit[]>([]);
  readonly loading = signal(true);
  readonly failed = signal(false);
  readonly loadingMore = signal(false);
  readonly hasMore = signal(false);
  readonly nextCursor = signal<string | undefined>(undefined);
  readonly statusFilter = signal('');
  readonly typeFilter = signal('');

  protected readonly statusOptions = Object.entries(CREDIT_STATUS_LABELS).map(([value, label]) => ({
    value,
    label,
  }));
  protected readonly typeOptions = Object.entries(CREDIT_TYPE_LABELS).map(([value, label]) => ({
    value,
    label,
  }));
  protected readonly statusLabel = creditStatusLabel;
  protected readonly statusTone = creditStatusTone;
  protected readonly typeLabel = creditTypeLabel;
  protected readonly typeIcon = creditTypeIcon;
  protected readonly originLabel = creditOriginLabel;

  ngOnInit(): void {
    this.loadCredits(true);
  }

  protected reload(): void {
    this.loadCredits(true);
  }

  onStatusChange(event: Event): void {
    this.statusFilter.set((event.target as HTMLSelectElement).value);
    this.loadCredits(true);
  }

  onTypeChange(event: Event): void {
    this.typeFilter.set((event.target as HTMLSelectElement).value);
    this.loadCredits(true);
  }

  loadMore(): void {
    if (!this.hasMore() || this.loadingMore()) return;
    this.loadingMore.set(true);
    this.walletService
      .listCredits({
        cursor: this.nextCursor(),
        status: this.statusFilter() || undefined,
        type: this.typeFilter() || undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.credits.update((c) => [...c, ...res.items]);
          this.hasMore.set(Boolean(res.nextCursor));
          this.nextCursor.set(res.nextCursor ?? undefined);
          this.loadingMore.set(false);
        },
        error: () => this.loadingMore.set(false),
      });
  }

  private loadCredits(reset: boolean): void {
    if (reset) {
      this.loading.set(true);
      this.failed.set(false);
      this.credits.set([]);
      this.nextCursor.set(undefined);
    }
    this.walletService
      .listCredits({
        status: this.statusFilter() || undefined,
        type: this.typeFilter() || undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.credits.set(res.items);
          this.hasMore.set(Boolean(res.nextCursor));
          this.nextCursor.set(res.nextCursor ?? undefined);
          this.loading.set(false);
        },
        error: () => {
          this.failed.set(true);
          this.loading.set(false);
        },
      });
  }

  protected isInactive(status: CreditStatus): boolean {
    return status === 'SPENT' || status === 'EXPIRED' || status === 'CANCELLED';
  }
}
