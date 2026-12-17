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
import { WalletAdminService } from '../../services/wallet-admin';
import { WalletAuditLogEntry } from '../../../../core/models/wallet.model';
import {
  LucideChevronLeft,
  LucideChevronRight,
} from '@lucide/angular';

@Component({
  selector: 'app-audit-log',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, SlicePipe, LucideChevronLeft, LucideChevronRight],
  template: `
    <div class="p-6 max-w-5xl mx-auto space-y-6">
      <header>
        <h1 class="text-3xl font-bold text-foreground">Log de Auditoria</h1>
        <p class="mt-1 text-sm text-muted">
          Rastreio de todas as operações realizadas na plataforma
        </p>
      </header>

      <!-- Filtros -->
      <div class="grid grid-cols-3 gap-3">
        <input
          type="text"
          [value]="filters.walletId"
          (input)="onInput($event, 'walletId')"
          placeholder="Wallet ID"
          class="form-input text-sm"
        />
        <input
          type="text"
          [value]="filters.creditId"
          (input)="onInput($event, 'creditId')"
          placeholder="Credit ID"
          class="form-input text-sm"
        />
        <input
          type="text"
          [value]="filters.action"
          (input)="onInput($event, 'action')"
          placeholder="Ação (ex: ISSUE, CANCEL...)"
          class="form-input text-sm"
        />
      </div>
      <button
        (click)="search()"
        class="px-4 py-2 text-sm rounded-lg font-medium hover:opacity-90 transition-opacity bg-brand text-brand-foreground hover:bg-brand-hover"
      >
        Buscar
      </button>

      <!-- Tabela -->
      <section
        class="bg-surface rounded-xl border border-border overflow-hidden"
      >
        @if (loading()) {
          <div class="flex justify-center py-12">
            <div
              class="w-6 h-6 border-2 border-border-strong border-t-transparent rounded-full animate-spin"
            ></div>
          </div>
        } @else if (entries().length === 0) {
          <p class="text-sm text-muted text-center py-12">Nenhuma entrada encontrada.</p>
        } @else {
          <table class="w-full text-sm">
            <thead
              class="bg-surface-subtle border-b border-border"
            >
              <tr>
                <th class="text-left px-4 py-3 text-xs font-medium text-muted uppercase">
                  Ação
                </th>
                <th class="text-left px-4 py-3 text-xs font-medium text-muted uppercase">
                  Realizado por
                </th>
                <th class="text-left px-4 py-3 text-xs font-medium text-muted uppercase">
                  Wallet ID
                </th>
                <th class="text-left px-4 py-3 text-xs font-medium text-muted uppercase">
                  Credit ID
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
                      {{ entry.action }}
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
                    {{ entry.createdAt | date: 'dd/MM/yyyy HH:mm:ss' }}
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

  readonly entries = signal<WalletAuditLogEntry[]>([]);
  readonly loading = signal(false);
  readonly currentPage = signal(1);
  readonly pageSize = 50;

  filters: { walletId: string; creditId: string; action: string } = {
    walletId: '',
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
        error: () => this.loading.set(false),
      });
  }
}
