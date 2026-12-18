import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AdminWalletOverview } from '../../../../core/models/wallet-admin.model';
import { WalletAdminService } from '../../services/wallet-admin';
import { walletRoleLabel } from '../../services/wallet-admin.presentation';
import { UiLoaderComponent } from '../../../../shared/ui/loader/ui-loader';

@Component({
  selector: 'app-wallet-overview',
  imports: [RouterLink, DecimalPipe, UiLoaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ` <div class="mt-6 space-y-5">
    <header class="flex flex-wrap justify-between gap-3">
      <h2 class="text-lg font-semibold">Créditos da plataforma</h2>
      <a routerLink="/admin/users" [queryParams]="{ tab: 'wallets' }" class="btn-secondary"
        >Ver carteiras em Usuários</a
      >
    </header>
    @if (error()) {
      <div class="alert alert-danger" role="alert">
        {{ error() }}<button class="btn-secondary" (click)="load()">Tentar novamente</button>
      </div>
    } @else if (overview(); as data) {
      <div class="grid gap-4 lg:grid-cols-3">
        <a
          class="card hover:border-brand"
          routerLink="/admin/users"
          [queryParams]="{ tab: 'wallets' }"
          ><p class="text-sm text-muted">Créditos disponíveis</p>
          <strong class="text-2xl tabular-nums">{{ data.availableCredits | number }}</strong>
          <p class="mt-2 text-sm text-brand">{{ data.wallets | number }} carteiras</p></a
        >
        <a
          class="card hover:border-brand"
          routerLink="/admin/users"
          [queryParams]="{ tab: 'wallets', hasReservations: true }"
          ><p class="text-sm text-muted">Créditos reservados</p>
          <strong class="text-2xl tabular-nums">{{ data.frozenCredits | number }}</strong>
          <p class="mt-2 text-sm text-brand">Ver reservas</p></a
        >
        <a
          class="card hover:border-brand"
          routerLink="/admin/users"
          [queryParams]="{ tab: 'wallets', hasDiscrepancy: true }"
          ><p class="text-sm text-muted">Carteiras com divergências</p>
          <strong class="text-2xl tabular-nums">{{ data.discrepancies | number }}</strong>
          <p class="mt-2 text-sm text-brand">Revisar carteiras</p></a
        >
      </div>
      <section class="card">
        <h3 class="mb-3 font-semibold">Carteiras por perfil</h3>
        <div class="divide-y divide-border">
          @for (item of data.byRole; track item.role) {
            <a
              class="grid grid-cols-[8rem_1fr_3rem] items-center gap-3 py-3 text-sm hover:text-brand"
              routerLink="/admin/users"
              [queryParams]="{ tab: 'wallets', role: item.role }"
            >
              <span>{{ roleLabel(item.role) }}</span
              ><span class="h-2 rounded-full bg-surface-subtle"
                ><span
                  class="block h-2 rounded-full bg-brand"
                  [style.width.%]="data.wallets ? (100 * item.count) / data.wallets : 0"
                ></span></span
              ><strong class="text-right tabular-nums">{{ item.count | number }}</strong></a
            >
          } @empty {
            <p class="text-sm text-muted">Nenhuma carteira cadastrada.</p>
          }
        </div>
      </section>
      <a class="btn-secondary" routerLink="/admin/reports">Ver relatório de créditos</a>
    } @else {
      <ui-loader label="Carregando saldos e reservas" />
    }
  </div>`,
})
export class WalletOverviewPage {
  readonly overview = signal<AdminWalletOverview | null>(null);
  readonly roleLabel = walletRoleLabel;
  readonly error = signal('');
  private readonly service = inject(WalletAdminService);
  private readonly destroy = inject(DestroyRef);
  constructor() {
    this.load();
  }
  load() {
    this.error.set('');
    this.service
      .getOverview()
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: (data) => this.overview.set(data),
        error: (e) => this.error.set(e.message || 'Não foi possível consultar os saldos.'),
      });
  }
}
