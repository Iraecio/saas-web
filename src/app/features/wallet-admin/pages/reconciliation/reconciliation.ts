import { ActivatedRoute } from '@angular/router';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe, DecimalPipe, SlicePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { WalletAdminService } from '../../services/wallet-admin';
import { AppStateService } from '../../../../core/services/app-state';
import { ReconciliationResult } from '../../../../core/models/wallet.model';
import { NotificationService } from '../../../../core/services/notification';
import { UiModalComponent } from '../../../../shared/ui/dialog/dialog';
import { UiLoaderComponent } from '../../../../shared/ui/loader/ui-loader';
import { UiPageHeaderComponent } from '../../../../shared/ui/page-header/ui-page-header';
import { UiStateComponent } from '../../../../shared/ui/state/ui-state';
import { UiStatusComponent } from '../../../../shared/ui/status/ui-status';
import { LucideRefreshCw } from '@lucide/angular';

type ReconciliationFilter = '' | 'OK' | 'MISMATCH';

@Component({
  selector: 'app-reconciliation',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    DecimalPipe,
    SlicePipe,
    FormsModule,
    LucideRefreshCw,
    UiLoaderComponent,
    UiModalComponent,
    UiPageHeaderComponent,
    UiStateComponent,
    UiStatusComponent,
  ],
  template: `
    <div class="page-root mx-auto max-w-5xl space-y-6 p-6">
      <ui-page-header
        title="Conciliação"
        [description]="
          walletId
            ? 'Carteira selecionada: ' + walletId
            : 'Verifique a consistência dos saldos das carteiras'
        "
      >
        <button
          uiPageActions
          type="button"
          class="btn-secondary"
          [disabled]="loading()"
          (click)="loadResults()"
        >
          <svg
            lucideRefreshCw
            class="size-4"
            [class.animate-spin]="loading()"
            aria-hidden="true"
          ></svg>
          Atualizar
        </button>
      </ui-page-header>

      <div class="segmented" role="group" aria-label="Filtrar resultados">
        @for (option of filterOptions; track option.value) {
          <button
            type="button"
            class="segmented-item"
            [attr.aria-pressed]="statusFilter() === option.value"
            (click)="statusFilter.set(option.value)"
          >
            {{ option.label }}
          </button>
        }
      </div>

      <ui-modal
        [open]="correctionOpen()"
        title="Corrigir conciliação"
        [description]="
          confirmingCorrection()
            ? 'Carteira ' + (confirmingCorrection()!.walletId | slice: 0 : 12) + '…'
            : ''
        "
        size="sm"
        (closed)="correctionOpen.set(false)"
      >
        <label for="correction-reason" class="form-label">
          Motivo da correção <span class="text-danger" aria-hidden="true">*</span>
        </label>
        <textarea
          id="correction-reason"
          [(ngModel)]="correctionReason"
          rows="3"
          required
          class="form-input"
          placeholder="Fica registrado no log de auditoria"
        ></textarea>
        @if (correctionError()) {
          <p class="alert alert-danger mt-4" role="alert">{{ correctionError() }}</p>
        }
        <footer uiModalFooter class="ui-dialog__footer">
          <button type="button" class="btn-ghost" (click)="correctionOpen.set(false)">
            Cancelar
          </button>
          <button
            type="button"
            class="btn-primary"
            [disabled]="!correctionReason.trim() || correcting()"
            [attr.aria-busy]="correcting() || null"
            (click)="doCorrection()"
          >
            @if (correcting()) {
              <ui-loader size="sm" />
              Corrigindo…
            } @else {
              Confirmar correção
            }
          </button>
        </footer>
      </ui-modal>

      <section class="overflow-hidden rounded-xl border border-border bg-surface">
        @if (loading()) {
          <ui-state kind="loading" title="Carregando conciliações" />
        } @else if (failed()) {
          <ui-state kind="error" title="Não foi possível carregar as conciliações">
            <button type="button" class="btn-secondary" (click)="loadResults()">
              Tentar de novo
            </button>
          </ui-state>
        } @else if (filteredResults().length === 0) {
          <ui-state
            title="Nenhum resultado"
            [description]="
              statusFilter() === 'MISMATCH'
                ? 'Nenhuma carteira com divergência.'
                : 'As verificações de saldo aparecem aqui.'
            "
          />
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead class="bg-surface-subtle">
                <tr>
                  <th scope="col" class="eyebrow px-4 py-3 text-left">Carteira</th>
                  <th scope="col" class="eyebrow px-4 py-3 text-right">Diferença</th>
                  <th scope="col" class="eyebrow px-4 py-3 text-left">Status</th>
                  <th scope="col" class="eyebrow px-4 py-3 text-left">Verificado em</th>
                  <th scope="col" class="px-4 py-3"><span class="sr-only">Ações</span></th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border">
                @for (result of filteredResults(); track result.id) {
                  <tr class="hover:bg-surface-subtle" [class.bg-danger-subtle]="!result.isBalanced">
                    <td class="table-cell font-mono text-xs text-muted" [title]="result.walletId">
                      {{ result.walletId | slice: 0 : 12 }}…
                    </td>
                    <td
                      class="table-cell text-right font-semibold"
                      [class.text-danger]="result.discrepancy"
                      [class.text-muted]="!result.discrepancy"
                    >
                      {{ result.discrepancy ?? 0 | number }}
                    </td>
                    <td class="table-cell">
                      <ui-status [tone]="result.isBalanced ? 'success' : 'danger'">
                        {{
                          result.status === 'CORRECTED'
                            ? 'Corrigido'
                            : result.isBalanced
                              ? 'Conferido'
                              : 'Divergente'
                        }}
                      </ui-status>
                    </td>
                    <td class="table-cell text-xs text-muted">
                      {{ result.createdAt | date: 'dd/MM/yyyy HH:mm' }}
                    </td>
                    <td class="table-cell text-right">
                      @if (!result.isBalanced && isSuperAdmin()) {
                        <button
                          type="button"
                          class="btn-secondary min-h-9"
                          (click)="openCorrection(result)"
                        >
                          Corrigir
                        </button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    </div>
  `,
})
export class ReconciliationPage implements OnInit {
  private readonly walletAdminService = inject(WalletAdminService);
  private readonly appState = inject(AppStateService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly notify = inject(NotificationService);

  readonly results = signal<ReconciliationResult[]>([]);
  readonly walletId = inject(ActivatedRoute).snapshot.queryParamMap.get('walletId') || undefined;
  readonly loading = signal(true);
  readonly failed = signal(false);
  readonly correctionOpen = signal(false);
  readonly statusFilter = signal<ReconciliationFilter>('');
  /** A API não filtra por status: o filtro é aplicado sobre o que já foi carregado. */
  readonly filteredResults = computed(() => {
    const filter = this.statusFilter();
    const results = this.results();
    if (filter === 'OK') return results.filter((r) => r.isBalanced);
    if (filter === 'MISMATCH') return results.filter((r) => !r.isBalanced);
    return results;
  });
  protected readonly filterOptions: { value: ReconciliationFilter; label: string }[] = [
    { value: '', label: 'Todas' },
    { value: 'MISMATCH', label: 'Divergentes' },
    { value: 'OK', label: 'Conferidas' },
  ];
  readonly confirmingCorrection = signal<ReconciliationResult | null>(null);
  readonly correcting = signal(false);
  readonly correctionError = signal<string | undefined>(undefined);
  correctionReason = '';

  readonly isSuperAdmin = () => this.appState.user()?.role === 'SUPER_ADMIN';

  ngOnInit(): void {
    this.loadResults();
  }

  loadResults(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.walletAdminService
      .getReconciliationResults({ walletId: this.walletId })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => {
          this.results.set(r);
          this.loading.set(false);
        },
        error: () => {
          this.failed.set(true);
          this.loading.set(false);
        },
      });
  }

  openCorrection(result: ReconciliationResult): void {
    this.confirmingCorrection.set(result);
    this.correctionReason = '';
    this.correctionError.set(undefined);
    this.correctionOpen.set(true);
  }

  doCorrection(): void {
    const result = this.confirmingCorrection();
    if (!result || !this.correctionReason.trim() || this.correcting()) return;
    this.correcting.set(true);
    this.correctionError.set(undefined);
    this.walletAdminService
      .correctReconciliation(result.id, this.correctionReason)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.correcting.set(false);
          this.correctionOpen.set(false);
          this.notify.success('Conciliação corrigida.');
          this.loadResults();
        },
        error: (err: Error) => {
          this.correcting.set(false);
          this.correctionError.set(err.message ?? 'Erro ao corrigir reconciliação');
        },
      });
  }
}
