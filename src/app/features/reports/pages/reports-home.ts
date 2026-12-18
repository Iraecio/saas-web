import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AppStateService } from '../../../core/services/app-state';
import { AnalyticsPage } from '../../wallet-admin/pages/analytics/analytics';
import { ImpersonationService } from '../../../core/services/impersonation';
import { ResellerCreditService } from '../../reseller-credits/services/reseller-credit';

import { CreditSale, PaginatedResult } from '../../../core/models/reseller-credit.model';

@Component({
  selector: 'app-reports-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AnalyticsPage, CurrencyPipe],
  template: ` @if (platform) {
      <app-analytics />
    } @else {
      <div class="p-6 space-y-6">
        <header>
          <h1 class="text-3xl font-bold">Relatórios oficiais</h1>
          <p class="text-sm text-muted">Somente dados disponíveis nas fontes oficiais.</p>
        </header>
        @if (loading()) {
          <p>Carregando...</p>
        } @else if (error()) {
          <p class="text-danger">{{ error() }}</p>
        }
        @if (sales().length) {
          <section class="card overflow-auto">
            <h2 class="p-4 font-semibold">Vendas e margem</h2>
            <table class="w-full">
              <tbody>
                @for (x of sales(); track x.id) {
                  <tr>
                    <td class="p-3">{{ x.clientId }}</td>
                    <td>{{ x.creditAmount }} créditos</td>
                    <td>{{ x.totalSaleCents / 100 | currency: 'BRL' }}</td>
                    <td>{{ x.marginCents / 100 | currency: 'BRL' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </section>
        }
        @if (!loading() && !sales().length && !error()) {
          <p class="text-muted">Nenhum relatório oficial disponível para este papel.</p>
        }
      </div>
    }`,
})
export class ReportsHomeComponent {
  private state = inject(AppStateService);
  readonly platform =
    (inject(ImpersonationService).effectiveRole() ?? this.state.userRole()) === 'SUPER_ADMIN';
  private trade = inject(ResellerCreditService);
  private destroyRef = inject(DestroyRef);

  readonly sales = signal<CreditSale[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  constructor() {
    if (this.platform) return;
    if (this.state.isReseller()) {
      this.trade
        .listSales({ limit: 50 })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (r) => {
            this.sales.set(
              Array.isArray(r)
                ? r
                : ((r as PaginatedResult<CreditSale>).data ??
                    (r as PaginatedResult<CreditSale>).items ??
                    []),
            );
            this.loading.set(false);
          },
          error: (e) => {
            this.error.set(e.message);
            this.loading.set(false);
          },
        });
    } else this.loading.set(false);
  }
}
