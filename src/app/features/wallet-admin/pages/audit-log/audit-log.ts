import { ActivatedRoute } from '@angular/router';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe, SlicePipe } from '@angular/common';
import { WALLET_AUDIT_ACTIONS } from '../../services/wallet-admin.presentation';
import { WalletAdminService } from '../../services/wallet-admin';
import { WalletAuditLogEntry } from '../../../../core/models/wallet.model';
import { LucideChevronLeft, LucideChevronRight } from '@lucide/angular';

@Component({
  selector: 'app-audit-log',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, SlicePipe, LucideChevronLeft, LucideChevronRight],
  template: `
    <div class="mt-6 space-y-5">
      <header>
        <h2 class="text-lg font-semibold">Auditoria de créditos</h2>
        <p class="mt-1 text-sm text-muted">Consulte operações por carteira, crédito ou ação.</p>
      </header>

      <!-- Filtros -->
      <div class="grid sm:grid-cols-3 gap-3">
        <input
          aria-label="ID da carteira"
          type="text"
          [value]="filters.walletId"
          (input)="onInput($event, 'walletId')"
          placeholder="ID da carteira"
          class="form-input text-sm"
        />
        <input
          aria-label="ID do crédito"
          type="text"
          [value]="filters.creditId"
          (input)="onInput($event, 'creditId')"
          placeholder="ID do crédito"
          class="form-input text-sm"
        />
        <select
          aria-label="Ação"
          [value]="filters.action"
          (change)="onInput($event, 'action')"
          class="form-input text-sm"
        >
          <option value="">Todas as ações</option>
          @for (action of actionOptions; track action[0]) {
            <option [value]="action[0]">{{ action[1] }}</option>
          }
        </select>
      </div>
      <button
        (click)="search()"
        class="px-4 py-2 text-sm rounded-lg font-medium hover:opacity-90 transition-opacity bg-brand text-brand-foreground hover:bg-brand-hover"
      >
        Buscar
      </button>

      <!-- Tabela -->
      <section class="bg-surface rounded-xl border border-border overflow-x-auto">
        @if (loading()) {
          <div class="flex justify-center py-12">
            <div
              class="w-6 h-6 border-2 border-border-strong border-t-transparent rounded-full animate-spin"
            ></div>
          </div>
        } @else if (failed()) {
          <p role="alert" class="p-4 text-danger">
            Não foi possível consultar a auditoria. Tente buscar novamente.
          </p>
        } @else if (entries().length === 0) {
          <p class="text-sm text-muted text-center py-12">Nenhuma entrada encontrada.</p>
        } @else {
          <table class="w-full text-sm">
            <thead class="bg-surface-subtle border-b border-border">
              <tr>
                <th class="text-left px-4 py-3 text-xs font-medium text-muted uppercase">Ação</th>
                <th class="text-left px-4 py-3 text-xs font-medium text-muted uppercase">
                  Realizado por
                </th>
                <th class="text-left px-4 py-3 text-xs font-medium text-muted uppercase">
                  ID da carteira
                </th>
                <th class="text-left px-4 py-3 text-xs font-medium text-muted uppercase">
                  ID do crédito
                </th>
                <th class="text-left px-4 py-3 text-xs font-medium text-muted uppercase">
                  Data/Hora
                </th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border">
              @for (entry of entries(); track entry.id) {
                <tr class="hover:bg-surface-subtle">
                  <td class="px-4 py-3">
                    <span
                      class="text-xs px-2 py-0.5 rounded-md bg-surface-subtle font-mono font-medium text-foreground"
                    >
                      {{ actions[entry.action] || entry.action }}
                    </span>
                  </td>
                  <td class="px-4 py-3 font-mono text-xs text-muted">
                    {{ entry.performedBy | slice: 0 : 8 }}…
                  </td>
                  <td class="px-4 py-3 font-mono text-xs text-muted">
                    @if (entry.walletId) {
                      {{ entry.walletId | slice: 0 : 8 }}…
                    } @else {
                      —
                    }
                  </td>
                  <td class="px-4 py-3 font-mono text-xs text-muted">
                    @if (entry.creditId) {
                      {{ entry.creditId | slice: 0 : 8 }}…
                    } @else {
                      —
                    }
                  </td>
                  <td class="px-4 py-3 text-muted text-xs">
                    {{ entry.performedAt || entry.createdAt | date: 'dd/MM/yyyy HH:mm:ss' }}
                  </td>
                </tr>
              }
            </tbody>
          </table>

          <!-- Paginação -->
          <div class="flex items-center justify-between px-4 py-4 border-t border-border">
            <button
              (click)="prevPage()"
              [disabled]="currentPage() === 1"
              class="text-sm px-3 py-1.5 rounded-lg border border-border disabled:opacity-40 hover:bg-surface-subtle transition-colors"
            >
              <svg lucideChevronLeft class="size-4" aria-hidden="true"></svg>
              Anterior
            </button>
            <span class="text-sm text-muted">Página {{ currentPage() }}</span>
            <button
              (click)="nextPage()"
              [disabled]="entries().length < pageSize"
              class="text-sm px-3 py-1.5 rounded-lg border border-border disabled:opacity-40 hover:bg-surface-subtle transition-colors"
            >
              Próxima
              <svg lucideChevronRight class="size-4" aria-hidden="true"></svg>
            </button>
          </div>
        }
      </section>
    </div>
  `,
})
export class AuditLogPage implements OnInit {
  private readonly walletAdminService = inject(WalletAdminService);
  private readonly destroyRef = inject(DestroyRef);

  readonly actions = WALLET_AUDIT_ACTIONS;
  readonly actionOptions = Object.entries(this.actions);
  readonly failed = signal(false);
  readonly entries = signal<WalletAuditLogEntry[]>([]);
  readonly loading = signal(false);
  readonly currentPage = signal(1);
  readonly pageSize = 50;

  filters: { walletId: string; creditId: string; action: string } = {
    walletId: inject(ActivatedRoute).snapshot.queryParamMap.get('walletId') || '',
    creditId: '',
    action: '',
  };

  ngOnInit(): void {
    this.loadEntries();
  }

  onInput(event: Event, field: 'walletId' | 'creditId' | 'action'): void {
    this.filters[field] = (event.target as HTMLInputElement).value;
  }

  search(): void {
    this.currentPage.set(1);
    this.loadEntries();
  }

  nextPage(): void {
    this.currentPage.update((p) => p + 1);
    this.loadEntries();
  }

  prevPage(): void {
    if (this.currentPage() <= 1) return;
    this.currentPage.update((p) => p - 1);
    this.loadEntries();
  }

  private loadEntries(): void {
    this.failed.set(false);
    this.loading.set(true);
    this.walletAdminService
      .getAuditLog({
        walletId: this.filters.walletId || undefined,
        creditId: this.filters.creditId || undefined,
        action: this.filters.action || undefined,
        offset: (this.currentPage() - 1) * this.pageSize,
        limit: this.pageSize,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (e) => {
          this.entries.set(e);
          this.loading.set(false);
        },
        error: () => {
          this.failed.set(true);
          this.loading.set(false);
        },
      });
  }
}
