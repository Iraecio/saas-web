import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  input,
  inject,
  signal,
} from '@angular/core';
import { Subscription } from 'rxjs';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CurrencyPipe, DatePipe, SlicePipe } from '@angular/common';
import { LucideChevronLeft, LucideChevronRight, LucideSearch } from '@lucide/angular';
import {
  CREDIT_ORIGIN_LABELS,
  CREDIT_STATUS_LABELS,
  CREDIT_TYPE_LABELS,
  creditOriginLabel,
  creditStatusLabel,
  creditStatusTone,
  creditTypeLabel,
} from '../../../../core/models/credit-presentation';
import { Credit } from '../../../../core/models/wallet.model';
import { UiPageHeaderComponent } from '../../../../shared/ui/page-header/ui-page-header';
import { UiStateComponent } from '../../../../shared/ui/state/ui-state';
import { UiStatusComponent } from '../../../../shared/ui/status/ui-status';
import { WalletAdminService } from '../../services/wallet-admin';

@Component({
  selector: 'app-credits-search',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CurrencyPipe,
    DatePipe,
    SlicePipe,
    LucideChevronLeft,
    LucideChevronRight,
    LucideSearch,
    UiPageHeaderComponent,
    UiStateComponent,
    UiStatusComponent,
  ],
  template: `
    <div class="space-y-5">
      @if (!ownerId()) {
        <ui-page-header
          title="Busca de créditos"
          description="Filtre e explore créditos de todos os usuários"
        />
      }
      <form
        class="card grid gap-4 sm:grid-cols-2 lg:items-end"
        [class]="
          ownerId() ? 'lg:grid-cols-[1fr_1fr_1fr_auto]' : 'lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto]'
        "
        (submit)="$event.preventDefault(); search()"
      >
        @if (!ownerId()) {
          <div>
            <label for="cs-user" class="form-label">ID do usuário</label>
            <input
              id="cs-user"
              type="text"
              [value]="filters.userId"
              (input)="onInput($event, 'userId')"
              placeholder="Todos"
              spellcheck="false"
              class="form-input font-mono"
            />
          </div>
        }
        <div>
          <label for="cs-status" class="form-label">Status</label>
          <select
            id="cs-status"
            [value]="filters.status"
            (change)="onSelect($event, 'status')"
            class="form-input"
          >
            <option value="">Todos</option>
            @for (option of statusOptions; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
        </div>
        <div>
          <label for="cs-type" class="form-label">Tipo</label>
          <select
            id="cs-type"
            [value]="filters.type"
            (change)="onSelect($event, 'type')"
            class="form-input"
          >
            <option value="">Todos</option>
            @for (option of typeOptions; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
        </div>
        <div>
          <label for="cs-origin" class="form-label">Origem</label>
          <select
            id="cs-origin"
            [value]="filters.originType"
            (change)="onSelect($event, 'originType')"
            class="form-input"
          >
            <option value="">Todas</option>
            @for (option of originOptions; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
        </div>
        <button type="submit" class="btn-primary" [disabled]="loading()">
          <svg lucideSearch class="size-4" aria-hidden="true"></svg>
          Buscar
        </button>
      </form>

      <section
        class="overflow-hidden rounded-xl border border-border bg-surface"
        [attr.aria-busy]="loading() || null"
      >
        @if (loading()) {
          <ui-state kind="loading" title="Buscando créditos" />
        } @else if (failed()) {
          <ui-state kind="error" title="Não foi possível buscar os créditos">
            <button type="button" class="btn-secondary" (click)="reload()">Tentar de novo</button>
          </ui-state>
        } @else if (credits().length === 0) {
          <ui-state
            title="Nenhum crédito encontrado"
            description="Ajuste os filtros e busque de novo."
          />
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead class="bg-surface-subtle">
                <tr>
                  <th scope="col" class="eyebrow px-4 py-3 text-left">ID</th>
                  <th scope="col" class="eyebrow px-4 py-3 text-right">Valor</th>
                  <th scope="col" class="eyebrow px-4 py-3 text-left">Tipo</th>
                  <th scope="col" class="eyebrow px-4 py-3 text-left">Origem</th>
                  <th scope="col" class="eyebrow px-4 py-3 text-left">Status</th>
                  <th scope="col" class="eyebrow px-4 py-3 text-left">Emitido em</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border">
                @for (credit of credits(); track credit.id) {
                  <tr class="hover:bg-surface-subtle">
                    <td class="table-cell font-mono text-xs text-muted" [title]="credit.id">
                      {{ credit.id | slice: 0 : 8 }}…
                    </td>
                    <td class="table-cell text-right font-semibold">
                      {{ credit.valueCents / 100 | currency: 'BRL' }}
                    </td>
                    <td class="table-cell">{{ typeLabel(credit.type) }}</td>
                    <td class="table-cell">{{ originLabel(credit.originType) }}</td>
                    <td class="table-cell">
                      <ui-status [tone]="statusTone(credit.status)">{{
                        statusLabel(credit.status)
                      }}</ui-status>
                    </td>
                    <td class="table-cell text-xs text-muted">
                      {{ credit.issuedAt | date: 'dd/MM/yyyy' }}
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }

        @if (!loading() && !failed() && (credits().length > 0 || currentPage() > 1)) {
          <nav
            class="flex items-center justify-between border-t border-border px-4 py-3"
            aria-label="Paginação"
          >
            <button
              type="button"
              class="btn-ghost"
              [disabled]="currentPage() === 1"
              (click)="prevPage()"
            >
              <svg lucideChevronLeft class="size-4" aria-hidden="true"></svg>
              Anterior
            </button>
            <span class="text-sm text-muted tabular-nums" aria-live="polite"
              >Página {{ currentPage() }}</span
            >
            <button type="button" class="btn-ghost" [disabled]="!hasMore()" (click)="nextPage()">
              Próxima
              <svg lucideChevronRight class="size-4" aria-hidden="true"></svg>
            </button>
          </nav>
        }
      </section>
    </div>
  `,
})
export class CreditsSearchPage implements OnInit {
  private readonly walletAdminService = inject(WalletAdminService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly ownerId = input<string>();
  readonly credits = signal<Credit[]>([]);
  readonly loading = signal(false);
  readonly failed = signal(false);
  readonly currentPage = signal(1);
  readonly pageSize = 20;
  readonly hasMore = signal(false);
  private request?: Subscription;

  protected readonly statusOptions = options(CREDIT_STATUS_LABELS);
  protected readonly typeOptions = options(CREDIT_TYPE_LABELS);
  protected readonly originOptions = options(CREDIT_ORIGIN_LABELS);
  protected readonly statusLabel = creditStatusLabel;
  protected readonly statusTone = creditStatusTone;
  protected readonly typeLabel = creditTypeLabel;
  protected readonly originLabel = creditOriginLabel;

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

  protected reload(): void {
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
    this.failed.set(false);
    this.request?.unsubscribe();
    this.request = this.walletAdminService
      .searchCredits({
        userId: this.ownerId() || this.filters.userId || undefined,
        status: this.filters.status || undefined,
        type: this.filters.type || undefined,
        originType: this.filters.originType || undefined,
        offset: (this.currentPage() - 1) * this.pageSize,
        limit: this.pageSize,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ items, total }) => {
          this.credits.set(items);
          this.hasMore.set(
            total == null
              ? items.length === this.pageSize
              : this.currentPage() * this.pageSize < total,
          );
          this.loading.set(false);
        },
        error: () => {
          this.failed.set(true);
          this.loading.set(false);
        },
      });
  }
}

function options(labels: Record<string, string>): { value: string; label: string }[] {
  return Object.entries(labels).map(([value, label]) => ({ value, label }));
}
