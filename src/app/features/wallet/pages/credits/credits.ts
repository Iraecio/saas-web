import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
  computed,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { WalletService } from '../../services/wallet';
import { Credit, CreditStatus, CreditType } from '../../../../core/models/wallet.model';
import { DatePipe, DecimalPipe, TitleCasePipe } from '@angular/common';

@Component({
  selector: 'app-credits-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DatePipe, DecimalPipe, TitleCasePipe],
  template: `
    <div class="p-6 max-w-4xl mx-auto space-y-6">
      <header class="flex items-center justify-between">
        <div>
          <h1 class="text-3xl font-bold text-foreground">Créditos</h1>
          <p class="mt-1 text-sm text-muted">Histórico de créditos da sua carteira</p>
        </div>
        <a
          routerLink="../"
          class="text-sm text-muted hover:text-foreground transition-colors"
          >← Voltar</a
        >
      </header>

      <!-- Filtros -->
      <div class="flex gap-3 flex-wrap">
        <select
          [value]="statusFilter()"
          (change)="onStatusChange($event)"
          class="form-input text-sm py-1.5 px-3 w-auto"
        >
          <option value="">Todos os status</option>
          <option value="AVAILABLE">Disponível</option>
          <option value="FROZEN">Congelado</option>
          <option value="SPENT">Gasto</option>
          <option value="CANCELLED">Cancelado</option>
          <option value="REFUNDED">Reembolsado</option>
          <option value="EXPIRED">Expirado</option>
        </select>

        <select
          [value]="typeFilter()"
          (change)="onTypeChange($event)"
          class="form-input text-sm py-1.5 px-3 w-auto"
        >
          <option value="">Todos os tipos</option>
          <option value="PAID">Pago</option>
          <option value="PROMOTIONAL">Promocional</option>
          <option value="EARNED">Ganho</option>
          <option value="BONUS">Bônus</option>
        </select>
      </div>

      <!-- Lista -->
      <section
        class="bg-surface rounded-xl border border-border overflow-hidden"
      >
        @if (loading()) {
          <div class="flex justify-center py-12">
            <div
              class="w-6 h-6 border-2 border-border-strong border-t-transparent rounded-full animate-spin"
            ></div>
          </div>
        } @else if (credits().length === 0) {
          <p class="text-muted text-sm text-center py-12">Nenhum crédito encontrado.</p>
        } @else {
          <div class="divide-y divide-border">
            @for (credit of credits(); track credit.id) {
              <a
                [routerLink]="[credit.id]"
                class="flex items-center justify-between px-6 py-4 hover:bg-surface-subtle transition-colors"
              >
                <div class="flex items-center gap-4">
                  <div
                    class="w-10 h-10 rounded-full flex items-center justify-center text-lg"
                    [class]="creditIconBg(credit.status)"
                  >
                    {{ creditIcon(credit.type) }}
                  </div>
                  <div>
                    <p class="text-sm font-medium text-foreground">
                      {{ credit.type | titlecase }} · {{ credit.originType | titlecase }}
                    </p>
                    <p class="text-xs text-muted mt-0.5">
                      {{ credit.issuedAt | date: 'dd/MM/yyyy' }}
                      @if (credit.expiresAt) {
                        · Expira {{ credit.expiresAt | date: 'dd/MM/yyyy' }}
                      }
                    </p>
                  </div>
                </div>
                <div class="flex items-center gap-3">
                  <span class="text-sm font-semibold" [class]="amountClass(credit.status)">
                    {{ credit.valueCents / 100 | number: '1.2-2' }}
                  </span>
                  <span
                    class="text-xs px-2 py-0.5 rounded-full font-medium"
                    [class]="statusBadgeClass(credit.status)"
                  >
                    {{ statusLabel(credit.status) }}
                  </span>
                </div>
              </a>
            }
          </div>

          @if (hasMore()) {
            <div class="px-6 py-4 border-t border-border text-center">
              <button
                (click)="loadMore()"
                [disabled]="loadingMore()"
                class="px-4 py-2 text-sm bg-surface-subtle text-foreground rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700 disabled:opacity-50 transition-colors"
              >
                {{ loadingMore() ? 'Carregando...' : 'Carregar mais' }}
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
  readonly loadingMore = signal(false);
  readonly hasMore = signal(false);
  readonly nextCursor = signal<string | undefined>(undefined);
  readonly statusFilter = signal('');
  readonly typeFilter = signal('');

  ngOnInit(): void {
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
        error: () => this.loading.set(false),
      });
  }

  creditIcon(type: CreditType): string {
    const map: Record<CreditType, string> = {
      PAID: '💳',
      PROMOTIONAL: '🎁',
      EARNED: '⭐',
      BONUS: '🎉',
    };
    return map[type] ?? '💰';
  }

  creditIconBg(status: CreditStatus): string {
    const map: Record<CreditStatus, string> = {
      AVAILABLE: 'bg-success-subtle',
      FROZEN: 'bg-brand-subtle',
      SPENT: 'bg-surface-subtle',
      CANCELLED: 'bg-danger-subtle',
      REFUNDED: 'bg-warning-subtle',
      EXPIRED: 'bg-surface-subtle',
    };
    return map[status] ?? 'bg-surface-subtle';
  }

  amountClass(status: CreditStatus): string {
    if (status === 'AVAILABLE') return 'text-success';
    if (status === 'SPENT' || status === 'EXPIRED' || status === 'CANCELLED')
      return 'text-muted';
    return 'text-foreground';
  }

  statusBadgeClass(status: CreditStatus): string {
    const map: Record<CreditStatus, string> = {
      AVAILABLE: 'bg-success-subtle text-success',
      FROZEN: 'bg-brand-subtle text-brand',
      SPENT: 'bg-surface-subtle text-muted',
      CANCELLED: 'bg-danger-subtle text-danger',
      REFUNDED: 'bg-warning-subtle text-warning',
      EXPIRED: 'bg-surface-subtle text-muted',
    };
    return map[status] ?? 'bg-surface-subtle text-foreground';
  }

  statusLabel(status: CreditStatus): string {
    const map: Record<CreditStatus, string> = {
      AVAILABLE: 'Disponível',
      FROZEN: 'Congelado',
      SPENT: 'Gasto',
      CANCELLED: 'Cancelado',
      REFUNDED: 'Reembolsado',
      EXPIRED: 'Expirado',
    };
    return map[status] ?? status;
  }
}
