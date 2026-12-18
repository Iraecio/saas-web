import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { WalletAdminService } from '../../services/wallet-admin';
import { WalletAnalytics } from '../../../../core/models/wallet.model';

@Component({
  selector: 'app-analytics',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, DecimalPipe],
  template: `
    <div class="p-6 max-w-4xl mx-auto space-y-6">
      <header>
        <h1 class="text-3xl font-bold text-foreground">Relatórios</h1>
        <p class="mt-1 text-sm text-muted">Movimentação de créditos da plataforma</p>
      </header>

      <!-- Filtro de período -->
      <form
        [formGroup]="periodForm"
        (ngSubmit)="loadAnalytics()"
        class="flex flex-wrap items-end gap-3"
      >
        <div>
          <label for="analytics-from" class="block text-xs font-medium text-muted mb-1">De</label>
          <input
            id="analytics-from"
            type="date"
            formControlName="from"
            class="form-input text-sm"
          />
        </div>
        <div>
          <label for="analytics-to" class="block text-xs font-medium text-muted mb-1">Até</label>
          <input id="analytics-to" type="date" formControlName="to" class="form-input text-sm" />
        </div>
        <button
          type="submit"
          [disabled]="loading()"
          class="px-4 py-2 text-sm rounded-lg font-medium hover:opacity-90 transition-opacity bg-brand text-brand-foreground hover:bg-brand-hover"
        >
          {{ loading() ? 'Carregando…' : 'Aplicar' }}
        </button>
      </form>

      @if (error()) {
        <p role="alert" class="alert alert-danger">{{ error() }}</p>
      } @else if (loading()) {
        <div class="flex justify-center py-12">
          <div
            class="w-8 h-8 border-2 border-border-strong border-t-transparent rounded-full animate-spin"
          ></div>
        </div>
      } @else if (analytics()) {
        <!-- Cards de resumo -->
        <div class="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div class="bg-surface rounded-xl border border-border p-5">
            <p class="text-xs text-muted mb-1">Emitidos</p>
            <p class="text-2xl font-bold text-success">
              {{ analytics()!.totalIssued | number }}
            </p>
          </div>

          <div class="bg-surface rounded-xl border border-border p-5">
            <p class="text-xs text-muted mb-1">Consumidos</p>
            <p class="text-2xl font-bold text-brand">
              {{ analytics()!.totalSpent | number }}
            </p>
          </div>

          <div class="bg-surface rounded-xl border border-border p-5">
            <p class="text-xs text-muted mb-1">Estornados</p>
            <p class="text-2xl font-bold text-warning">
              {{ analytics()!.totalRefunded | number }}
            </p>
          </div>

          <div class="bg-surface rounded-xl border border-border p-5">
            <p class="text-xs text-muted mb-1">Expirados</p>
            <p class="text-2xl font-bold text-danger">
              {{ analytics()!.totalExpired | number }}
            </p>
          </div>

          <div class="bg-surface rounded-xl border border-border p-5 col-span-2 md:col-span-1">
            <p class="text-xs text-muted mb-1">Consumo sobre emissões</p>
            <p class="text-2xl font-bold text-foreground">
              {{
                analytics()!.totalIssued
                  ? ((analytics()!.totalSpent / analytics()!.totalIssued) * 100 | number: '1.1-1')
                  : 0
              }}%
            </p>
            <!-- Barra de progresso -->
            <div class="mt-2 bg-border/60 rounded-full h-2">
              <div
                class="h-2 rounded-full bg-success transition-[width] duration-300 ease-out"
                [style.width.%]="
                  analytics()!.totalIssued
                    ? clamp(100, (analytics()!.totalSpent / analytics()!.totalIssued) * 100)
                    : 0
                "
              ></div>
            </div>
          </div>
        </div>

        <!-- Período analisado -->
        <p class="text-xs text-muted text-center">
          O consumo pode incluir créditos emitidos antes do período selecionado.
        </p>
      } @else {
        <p class="text-muted text-sm text-center py-8">Selecione um período para ver os dados.</p>
      }
    </div>
  `,
})
export class AnalyticsPage implements OnInit {
  private readonly walletAdminService = inject(WalletAdminService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly clamp = Math.min;
  readonly analytics = signal<WalletAnalytics | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');

  readonly periodForm = this.fb.nonNullable.group({
    from: [this.defaultFrom()],
    to: [this.defaultTo()],
  });

  ngOnInit(): void {
    this.loadAnalytics();
  }

  loadAnalytics(): void {
    if (this.loading()) return;
    this.error.set('');
    const { from, to } = this.periodForm.getRawValue();
    if (from && to && from > to) {
      this.error.set('Período inválido.');
      return;
    }
    this.loading.set(true);
    this.walletAdminService
      .getAnalytics({
        from: from ? new Date(from + 'T00:00:00').toISOString() : undefined,
        to: to ? new Date(to + 'T23:59:59.999').toISOString() : undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (a) => {
          this.analytics.set(a);
          this.loading.set(false);
        },
        error: (e) => {
          this.loading.set(false);
          this.error.set(e.message || 'Falha ao consultar relatório.');
        },
      });
  }

  private defaultFrom(): string {
    const d = new Date();
    d.setDate(1);
    return d.toLocaleDateString('sv-SE');
  }

  private defaultTo(): string {
    return new Date().toLocaleDateString('sv-SE');
  }
}
