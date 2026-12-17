import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { PlatformCreditPrice } from '../../../../core/models/credit-price.model';
import { CreditPriceSettingsService } from '../../services/credit-price-settings';

@Component({
  selector: 'app-credit-price-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CurrencyPipe, DatePipe, ReactiveFormsModule],
  template: `
    <div class="page-root space-y-6 p-6">
      <header>
        <h2 class="text-2xl font-bold text-foreground">Valor dos créditos</h2>
        <p class="mt-1 text-sm text-muted">
          Defina quanto cada crédito custará para os revendedores. Novos valores não alteram compras
          anteriores.
        </p>
      </header>

      @if (error()) {
        <div
          class="flex flex-col gap-3 rounded-xl border border-danger/30 bg-danger-subtle p-4 text-sm text-danger sm:flex-row sm:items-center sm:justify-between"
          role="alert"
        >
          <span>{{ error() }}</span>
          <button type="button" class="btn-secondary" [disabled]="loading()" (click)="load()">
            Tentar novamente
          </button>
        </div>
      }

      @if (success()) {
        <p
          class="rounded-xl border border-success/30 bg-success-subtle p-4 text-sm text-success"
          role="status"
        >
          {{ success() }}
        </p>
      }

      <section class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.8fr)]">
        <div
          class="rounded-xl border border-border bg-surface p-5"
        >
          <p class="text-sm font-medium text-muted">Preço vigente por crédito</p>
          @if (loading() && !current()) {
            <div
              class="mt-3 h-10 w-40 animate-pulse rounded bg-neutral-200 dark:bg-neutral-700"
            ></div>
          } @else if (current(); as price) {
            <p class="mt-2 text-4xl font-bold text-foreground">
              {{ price.unitPriceCents / 100 | currency: 'BRL' }}
            </p>
            <p class="mt-2 text-sm text-muted">
              Vigente desde {{ price.effectiveFrom | date: 'dd/MM/yyyy HH:mm' }}
            </p>
            @if (price.note) {
              <p class="mt-3 rounded-lg bg-surface-subtle p-3 text-sm">
                {{ price.note }}
              </p>
            }
          } @else {
            <p class="mt-3 text-lg font-semibold text-warning">
              Nenhum preço vigente configurado
            </p>
            <p class="mt-1 text-sm text-muted">
              Os revendedores não poderão comprar créditos até que um preço entre em vigor.
            </p>
          }
        </div>

        <form
          class="space-y-4 rounded-xl border border-border bg-surface p-5"
          [formGroup]="form"
          (ngSubmit)="save()"
        >
          <div>
            <h3 class="font-semibold text-foreground">Definir novo valor</h3>
            <p class="mt-1 text-xs text-muted">
              O histórico é permanente. Para reajustar, crie uma nova vigência.
            </p>
          </div>

          <label class="block text-sm font-medium text-foreground">
            Valor de cada crédito (R$)
            <input
              class="form-input mt-1 w-full"
              type="number"
              min="0.01"
              step="0.01"
              inputmode="decimal"
              formControlName="unitPrice"
              placeholder="Ex.: 1,50"
            />
            @if (form.controls.unitPrice.touched && form.controls.unitPrice.invalid) {
              <span class="mt-1 block text-xs font-normal text-danger">
                Informe um valor maior ou igual a R$ 0,01.
              </span>
            }
          </label>

          <label class="block text-sm font-medium text-foreground">
            Início da vigência (opcional)
            <input
              class="form-input mt-1 w-full"
              type="datetime-local"
              formControlName="effectiveFrom"
            />
            <span class="mt-1 block text-xs font-normal text-muted">
              Deixe vazio para começar agora. A API não permite datas retroativas.
            </span>
          </label>

          <label class="block text-sm font-medium text-foreground">
            Motivo ou observação (opcional)
            <textarea
              class="form-input mt-1 min-h-20 w-full"
              formControlName="note"
              placeholder="Ex.: Reajuste da tabela comercial"
            ></textarea>
          </label>

          <button type="submit" class="btn-primary w-full" [disabled]="form.invalid || saving()">
            {{ saving() ? 'Salvando...' : 'Salvar novo valor' }}
          </button>
        </form>
      </section>

      <section
        class="overflow-hidden rounded-xl border border-border bg-surface"
      >
        <div class="border-b border-border p-5">
          <h3 class="font-semibold text-foreground">Histórico de valores</h3>
          <p class="mt-1 text-sm text-muted">{{ total() }} vigência(s) registrada(s).</p>
        </div>

        @if (!loading() && history().length === 0) {
          <p class="p-6 text-center text-sm text-muted">Nenhum valor foi registrado ainda.</p>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead class="bg-surface-subtle text-muted">
                <tr>
                  <th class="px-5 py-3 font-medium">Valor por crédito</th>
                  <th class="px-5 py-3 font-medium">Início da vigência</th>
                  <th class="px-5 py-3 font-medium">Observação</th>
                  <th class="px-5 py-3 font-medium">Registrado em</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border">
                @for (price of history(); track price.id) {
                  <tr>
                    <td class="px-5 py-4 font-semibold text-foreground">
                      {{ price.unitPriceCents / 100 | currency: 'BRL' }}
                    </td>
                    <td class="whitespace-nowrap px-5 py-4">
                      {{ price.effectiveFrom | date: 'dd/MM/yyyy HH:mm' }}
                    </td>
                    <td class="max-w-md px-5 py-4 text-muted">{{ price.note || '—' }}</td>
                    <td class="whitespace-nowrap px-5 py-4 text-muted">
                      {{ price.createdAt | date: 'dd/MM/yyyy HH:mm' }}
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
export class CreditPriceSettingsPage {
  private readonly service = inject(CreditPriceSettingsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);
  readonly current = signal<PlatformCreditPrice | null>(null);
  readonly history = signal<PlatformCreditPrice[]>([]);
  readonly total = signal(0);

  readonly form = this.fb.nonNullable.group({
    unitPrice: [null as number | null, [Validators.required, Validators.min(0.01)]],
    effectiveFrom: [''],
    note: [''],
  });

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.service
      .getOverview()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (overview) => {
          this.current.set(overview.current ?? null);
          this.history.set(overview.history?.items ?? []);
          this.total.set(overview.history?.total ?? 0);
        },
        error: (error: Error) =>
          this.error.set(error.message || 'Não foi possível carregar os valores dos créditos.'),
      });
  }

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) return;

    const values = this.form.getRawValue();
    const unitPriceCents = Math.round(Number(values.unitPrice) * 100);
    if (!Number.isInteger(unitPriceCents) || unitPriceCents < 1) return;

    this.saving.set(true);
    this.error.set(null);
    this.success.set(null);
    this.service
      .setPrice({
        unitPriceCents,
        ...(values.effectiveFrom
          ? { effectiveFrom: new Date(values.effectiveFrom).toISOString() }
          : {}),
        ...(values.note.trim() ? { note: values.note.trim() } : {}),
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: () => {
          this.success.set('Novo valor de crédito registrado com sucesso.');
          this.form.reset({ unitPrice: null, effectiveFrom: '', note: '' });
          this.load();
        },
        error: (error: Error) =>
          this.error.set(error.message || 'Não foi possível salvar o novo valor.'),
      });
  }
}
