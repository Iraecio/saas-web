import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe, DecimalPipe, SlicePipe } from '@angular/common';
import { WalletAdminService } from '../../services/wallet-admin';
import { Credit, CreditStatus } from '../../../../core/models/wallet.model';

@Component({
  selector: 'app-credits-search',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, DecimalPipe, SlicePipe],
  template: `
    <div class="p-6 max-w-6xl mx-auto space-y-6">
      <header>
        <h1 class="text-3xl font-bold text-foreground">Busca de Créditos</h1>
        <p class="mt-1 text-sm text-muted">Filtre e explore créditos de todos os usuários</p>
      </header>

      <!-- Filtros -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
        <input
          type="text"
          [value]="filters.userId"
          (input)="onInput($event, 'userId')"
          placeholder="User ID"
          class="form-input text-sm"
        />
        <select
          [value]="filters.status"
          (change)="onSelect($event, 'status')"
          class="form-input text-sm"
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
          [value]="filters.type"
          (change)="onSelect($event, 'type')"
          class="form-input text-sm"
        >
          <option value="">Todos os tipos</option>
          <option value="PAID">Pago</option>
          <option value="PROMOTIONAL">Promocional</option>
          <option value="EARNED">Ganho</option>
          <option value="BONUS">Bônus</option>
        </select>
        <select
          [value]="filters.originType"
          (change)="onSelect($event, 'originType')"
          class="form-input text-sm"
        >
          <option value="">Todas as origens</option>
          <option value="PURCHASE">Compra</option>
          <option value="SERVICE_PAYMENT">Serviço</option>
          <option value="ADJUSTMENT">Ajuste</option>
          <option value="PROMOTION">Promoção</option>
          <option value="BONUS">Bônus</option>
        </select>
      </div>
      <button
        (click)="search()"
        class="px-4 py-2 text-sm rounded-lg font-medium hover:opacity-90 transition-opacity bg-brand text-brand-foreground hover:bg-brand-hover"
      >
        Buscar
      </button>

      <!-- Resultados -->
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
          <p class="text-sm text-muted text-center py-12">Nenhum crédito encontrado.</p>
        } @else {
          <table class="w-full text-sm">
            <thead
              class="bg-surface-subtle border-b border-border"
            >
              <tr>
                <th class="text-left px-4 py-3 text-xs font-medium text-muted uppercase">
                  ID
                </th>
                <th class="text-left px-4 py-3 text-xs font-medium text-muted uppercase">
                  Valor
                </th>
                <th class="text-left px-4 py-3 text-xs font-medium text-muted uppercase">
                  Tipo
                </th>
                <th class="text-left px-4 py-3 text-xs font-medium text-muted uppercase">
                  Origem
                </th>
                <th class="text-left px-4 py-3 text-xs font-medium text-muted uppercase">
                  Status
                </th>
                <th class="text-left px-4 py-3 text-xs font-medium text-muted uppercase">
                  Criado em
                </th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border">
              @for (credit of credits(); track credit.id) {
                <tr class="hover:bg-surface-subtle">
                  <td class="px-4 py-3 font-mono text-xs text-muted">
                    {{ credit.id | slice: 0 : 8 }}…
                  </td>
                  <td class="px-4 py-3 font-semibold text-foreground">
                    {{ credit.valueCents / 100 | number: '1.2-2' }}
                  </td>
                  <td class="px-4 py-3 text-foreground">
                    {{ credit.type }}
                  </td>
                  <td class="px-4 py-3 text-foreground">
                    {{ credit.originType }}
                  </td>
                  <td class="px-4 py-3">
                    <span
                      class="text-xs px-2 py-0.5 rounded-full font-medium"
                      [class]="statusBadge(credit.status)"
                    >
                      {{ credit.status }}
                    </span>
                  </td>
                  <td class="px-4 py-3 text-muted text-xs">
                    {{ credit.issuedAt | date: 'dd/MM/yyyy' }}
                  </td>
                </tr>
              }
            </tbody>
          </table>

          <!-- Paginação -->
          <div
            class="flex items-center justify-between px-4 py-4 border-t border-border"
          >
            <button
              (click)="prevPage()"
              [disabled]="currentPage() === 1"
              class="text-sm px-3 py-1.5 rounded-lg border border-border disabled:opacity-40 hover:bg-surface-subtle transition-colors"
            >
              ← Anterior
            </button>
            <span class="text-sm text-muted">Página {{ currentPage() }}</span>
            <button
              (click)="nextPage()"
              [disabled]="credits().length < pageSize"
              class="text-sm px-3 py-1.5 rounded-lg border border-border disabled:opacity-40 hover:bg-surface-subtle transition-colors"
            >
              Próxima →
            </button>
          </div>
        }
      </section>
    </div>
  `,
})
export class CreditsSearchPage implements OnInit {
  private readonly walletAdminService = inject(WalletAdminService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly credits = signal<Credit[]>([]);
  readonly loading = signal(false);
  readonly currentPage = signal(1);
  readonly pageSize = 20;

  filters: { userId: string; status: string; type: string; originType: string } = {
    userId: '',
    status: '',
    type: '',
    originType: '',
  };

  ngOnInit(): void {
    const userId = this.route.snapshot.queryParamMap.get('userId');
    if (userId) this.filters.userId = userId;
    this.search();
  }

  onInput(event: Event, field: 'userId'): void {
    this.filters[field] = (event.target as HTMLInputElement).value;
  }

  onSelect(event: Event, field: 'status' | 'type' | 'originType'): void {
    this.filters[field] = (event.target as HTMLSelectElement).value;
  }

  search(): void {
    this.currentPage.set(1);
    this.loadCredits();
  }

  nextPage(): void {
    this.currentPage.update((p) => p + 1);
    this.loadCredits();
  }

  prevPage(): void {
    if (this.currentPage() <= 1) return;
    this.currentPage.update((p) => p - 1);
    this.loadCredits();
  }

  private loadCredits(): void {
    this.loading.set(true);
    this.walletAdminService
      .searchCredits({
        userId: this.filters.userId || undefined,
        status: this.filters.status || undefined,
        type: this.filters.type || undefined,
        originType: this.filters.originType || undefined,
        offset: (this.currentPage() - 1) * this.pageSize,
        limit: this.pageSize,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (c) => {
          this.credits.set(c);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  statusBadge(status: CreditStatus): string {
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
}
