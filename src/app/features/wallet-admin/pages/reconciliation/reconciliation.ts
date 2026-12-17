import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe, DecimalPipe, SlicePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { WalletAdminService } from '../../services/wallet-admin';
import { AppStateService } from '../../../../core/services/app-state';
import { ReconciliationResult } from '../../../../core/models/wallet.model';

@Component({
  selector: 'app-reconciliation',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, DecimalPipe, SlicePipe, FormsModule],
  template: `
    <div class="p-6 max-w-5xl mx-auto space-y-6">
      <header>
        <h1 class="text-3xl font-bold text-foreground">Reconciliação</h1>
        <p class="mt-1 text-sm text-muted">Verificar consistência dos saldos de carteiras</p>
      </header>

      <!-- Confirmação de correção -->
      @if (confirmingCorrection()) {
        <div class="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div
            class="bg-surface rounded-2xl border border-border p-6 max-w-md w-full space-y-4"
          >
            <h3 class="text-lg font-bold text-foreground">Confirmar Correção</h3>
            <p class="text-sm text-muted">
              Informe o motivo da correção da reconciliação da carteira
              <span class="font-mono">{{ confirmingCorrection()!.walletId | slice: 0 : 12 }}…</span>
            </p>
            <textarea
              [(ngModel)]="correctionReason"
              rows="3"
              class="form-input w-full text-sm"
              placeholder="Motivo da correção..."
            >
            </textarea>
            @if (correctionError()) {
              <p class="text-sm text-danger">{{ correctionError() }}</p>
            }
            <div class="flex justify-end gap-3">
              <button
                (click)="confirmingCorrection.set(null)"
                class="px-4 py-2 text-sm text-muted"
              >
                Cancelar
              </button>
              <button
                (click)="doCorrection()"
                [disabled]="!correctionReason.trim() || correcting()"
                class="px-4 py-2 text-sm bg-warning text-surface rounded-lg font-medium disabled:opacity-50 hover:bg-warning transition-colors"
              >
                {{ correcting() ? 'Corrigindo...' : 'Confirmar Correção' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Filtros -->
      <div class="flex gap-3">
        <select
          [value]="statusFilter()"
          (change)="onStatusChange($event)"
          class="form-input text-sm w-auto"
        >
          <option value="">Todos</option>
          <option value="OK">OK</option>
          <option value="MISMATCH">Divergência</option>
        </select>
        <button
          (click)="loadResults()"
          class="px-4 py-2 text-sm rounded-lg font-medium hover:opacity-90 transition-opacity bg-brand text-brand-foreground hover:bg-brand-hover"
        >
          Atualizar
        </button>
      </div>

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
        } @else if (results().length === 0) {
          <p class="text-sm text-muted text-center py-12">Nenhum resultado encontrado.</p>
        } @else {
          <table class="w-full text-sm">
            <thead
              class="bg-surface-subtle border-b border-border"
            >
              <tr>
                <th class="text-left px-4 py-3 text-xs font-medium text-muted uppercase">
                  Carteira
                </th>
                <th class="text-left px-4 py-3 text-xs font-medium text-muted uppercase">
                  Esperado
                </th>
                <th class="text-left px-4 py-3 text-xs font-medium text-muted uppercase">
                  Real
                </th>
                <th class="text-left px-4 py-3 text-xs font-medium text-muted uppercase">
                  Diferença
                </th>
                <th class="text-left px-4 py-3 text-xs font-medium text-muted uppercase">
                  Status
                </th>
                <th class="text-left px-4 py-3 text-xs font-medium text-muted uppercase">
                  Verificado
                </th>
                <th class="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border">
              @for (result of results(); track result.id) {
                <tr
                  class="hover:bg-surface-subtle"
                  [class.bg-red-50]="!result.isBalanced"
                  [class.dark:bg-red-900/10]="!result.isBalanced"
                >
                  <td class="px-4 py-3 font-mono text-xs text-muted">
                    {{ result.walletId | slice: 0 : 12 }}…
                  </td>
                  <td class="px-4 py-3 text-foreground">—</td>
                  <td class="px-4 py-3 text-foreground">—</td>
                  <td
                    class="px-4 py-3 font-semibold"
                    [class]="
                      result.discrepancy ? 'text-danger' : 'text-muted'
                    "
                  >
                    {{ result.discrepancy ?? 0 | number }}
                  </td>
                  <td class="px-4 py-3">
                    <span
                      class="text-xs px-2 py-0.5 rounded-full font-medium"
                      [class]="
                        result.isBalanced
                          ? 'bg-success-subtle text-success'
                          : 'bg-danger-subtle text-danger'
                      "
                    >
                      {{ result.isBalanced ? 'OK' : 'DIVERGENTE' }}
                    </span>
                  </td>
                  <td class="px-4 py-3 text-muted text-xs">
                    {{ result.createdAt | date: 'dd/MM/yyyy HH:mm' }}
                  </td>
                  <td class="px-4 py-3 text-right">
                    @if (!result.isBalanced && isSuperAdmin()) {
                      <button
                        (click)="openCorrection(result)"
                        class="text-xs text-warning hover:text-warning font-medium"
                      >
                        Corrigir
                      </button>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </section>
    </div>
  `,
})
export class ReconciliationPage implements OnInit {
  private readonly walletAdminService = inject(WalletAdminService);
  private readonly appState = inject(AppStateService);
  private readonly destroyRef = inject(DestroyRef);

  readonly results = signal<ReconciliationResult[]>([]);
  readonly loading = signal(true);
  readonly statusFilter = signal('');
  readonly confirmingCorrection = signal<ReconciliationResult | null>(null);
  readonly correcting = signal(false);
  readonly correctionError = signal<string | undefined>(undefined);
  correctionReason = '';

  readonly isSuperAdmin = () => this.appState.user()?.role === 'SUPER_ADMIN';

  ngOnInit(): void {
    this.loadResults();
  }

  onStatusChange(event: Event): void {
    this.statusFilter.set((event.target as HTMLSelectElement).value);
    this.loadResults();
  }

  loadResults(): void {
    this.loading.set(true);
    this.walletAdminService
      .getReconciliationResults()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => {
          this.results.set(r);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  openCorrection(result: ReconciliationResult): void {
    this.confirmingCorrection.set(result);
    this.correctionReason = '';
    this.correctionError.set(undefined);
  }

  doCorrection(): void {
    const result = this.confirmingCorrection();
    if (!result || !this.correctionReason.trim()) return;
    this.correcting.set(true);
    this.walletAdminService
      .correctReconciliation(result.id, this.correctionReason)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.correcting.set(false);
          this.confirmingCorrection.set(null);
          this.loadResults();
        },
        error: (err: Error) => {
          this.correcting.set(false);
          this.correctionError.set(err.message ?? 'Erro ao corrigir reconciliação');
        },
      });
  }
}
