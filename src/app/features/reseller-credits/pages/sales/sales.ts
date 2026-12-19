import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { EMPTY, Subject, Subscription, catchError, finalize, switchMap, timer } from 'rxjs';
import { CreditSale } from '../../../../core/models/reseller-credit.model';
import { ApiService } from '../../../../core/services/api';
import { UiDialogService } from '../../../../shared/ui/dialog/dialog';
import type { Directory, Member } from '../../../users/pages/directory/models';
import { ResellerCreditService } from '../../services/reseller-credit';

@Component({
  selector: 'app-credit-sales',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, CurrencyPipe, DatePipe, DecimalPipe],
  styles: `
    @media (width < 48rem) {
      table,
      tbody {
        display: block;
      }
      tbody tr {
        display: grid;
        gap: 0.5rem;
        padding: 1rem;
      }
      tbody td {
        display: flex;
        justify-content: space-between;
        gap: 1rem;
        padding: 0;
        white-space: normal;
        overflow-wrap: anywhere;
        text-align: right;
      }
      tbody td::before {
        content: attr(data-label);
        flex-shrink: 0;
        color: var(--ui-muted);
      }
    }
  `,
  template: `
    <div class="space-y-5">
      <section class="card space-y-4 p-4 sm:p-5">
        <h2 class="text-lg font-semibold">Vender créditos</h2>
        <form class="grid items-end gap-3 sm:grid-cols-[1fr_9rem_auto]" (ngSubmit)="sell()">
          <label class="min-w-0 text-sm"
            >Cliente da revenda
            <input
              type="search"
              class="form-input mt-1 w-full"
              placeholder="Nome, e-mail ou ID"
              autocomplete="off"
              [disabled]="saving()"
              [value]="term"
              (input)="search($event.target.value)"
            />
          </label>
          <label class="text-sm"
            >Créditos
            <input
              class="form-input mt-1 w-full"
              name="amount"
              type="number"
              min="1"
              step="1"
              required
              [disabled]="saving()"
              [(ngModel)]="amount"
            />
          </label>
          <button class="btn-primary" [disabled]="saving() || !client() || !validAmount()">
            {{ saving() ? 'Processando…' : 'Revisar venda' }}
          </button>
        </form>
        @if (searching()) {
          <p role="status" class="text-sm text-muted">Buscando clientes…</p>
        } @else if (matches(); as results) {
          <div class="max-h-56 overflow-y-auto divide-y divide-border text-sm">
            @for (user of results; track user.id) {
              <button
                type="button"
                class="block w-full cursor-pointer break-words p-3 text-left hover:bg-surface-subtle"
                (click)="choose(user)"
              >
                <strong>{{ user.name }}</strong> {{ user.email }}
              </button>
            } @empty {
              <p role="status" class="text-muted">Nenhum cliente ativo encontrado.</p>
            }
          </div>
        }
        @if (error()) {
          <p class="text-sm text-danger" role="alert">{{ error() }}</p>
        }
        @if (success()) {
          <p class="text-sm text-success" role="status">{{ success() }}</p>
        }
      </section>

      <section
        class="overflow-hidden rounded-lg border border-border bg-surface"
        [attr.aria-busy]="loading()"
      >
        <header class="flex flex-wrap items-center justify-between gap-3 p-4">
          <h2 class="text-lg font-semibold">Histórico de vendas</h2>
          <button type="button" class="btn-secondary" [disabled]="loading()" (click)="load(page())">
            {{ loading() ? 'Atualizando…' : 'Atualizar' }}
          </button>
        </header>
        @if (listError()) {
          <p class="p-4 text-danger" role="alert">{{ listError() }}</p>
        } @else if (sales().length) {
          <div class="overflow-x-auto">
            <table class="w-full whitespace-nowrap text-right text-sm tabular-nums">
              <thead class="max-md:sr-only bg-surface-subtle text-muted">
                <tr>
                  <th class="p-3 text-left">Cliente</th>
                  <th class="p-3">Créditos</th>
                  <th class="p-3">Valor da venda</th>
                  <th class="p-3">Custo</th>
                  <th class="p-3">Margem</th>
                  <th class="p-3">Data</th>
                </tr>
              </thead>
              <tbody>
                @for (sale of sales(); track sale.id) {
                  <tr class="border-t border-border">
                    <td data-label="Cliente" class="p-3 text-left">
                      {{ sale.client?.name || sale.client?.email || sale.clientId }}
                    </td>
                    <td data-label="Créditos" class="p-3">{{ sale.creditAmount | number }}</td>
                    <td data-label="Valor da venda" class="p-3">
                      {{ sale.totalSaleCents / 100 | currency: 'BRL' }}
                    </td>
                    <td data-label="Custo" class="p-3">
                      {{ sale.totalCostCents / 100 | currency: 'BRL' }}
                    </td>
                    <td data-label="Margem" class="p-3" [class.text-danger]="sale.marginCents < 0">
                      {{ sale.marginCents / 100 | currency: 'BRL' }}
                    </td>
                    <td data-label="Data" class="p-3">
                      {{ sale.createdAt | date: 'dd/MM/yyyy HH:mm' }}
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        } @else if (!loading()) {
          <p class="p-5 text-sm text-muted">Nenhuma venda registrada.</p>
        }
        @if (pages() > 1) {
          <footer
            class="flex items-center justify-between gap-2 border-t border-border p-3 text-sm flex-wrap"
          >
            <button
              class="btn-secondary"
              [disabled]="loading() || page() <= 1"
              (click)="load(page() - 1)"
            >
              Anterior
            </button>
            <span>{{ page() }} de {{ pages() }}</span>
            <button
              class="btn-secondary"
              [disabled]="loading() || page() >= pages()"
              (click)="load(page() + 1)"
            >
              Próxima
            </button>
          </footer>
        }
      </section>
    </div>
  `,
})
export class CreditSalesPage {
  private readonly service = inject(ResellerCreditService);
  private readonly api = inject(ApiService);
  private readonly dialog = inject(UiDialogService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly terms = new Subject<string>();
  private listRequest?: Subscription;
  readonly sales = signal<CreditSale[]>([]);
  readonly page = signal(1);
  readonly pages = signal(1);
  readonly client = signal<Member | null>(null);
  readonly matches = signal<Member[] | null>(null);
  readonly searching = signal(false);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly listError = signal('');
  readonly error = signal('');
  readonly success = signal('');
  term = '';
  amount = 1;

  constructor() {
    this.terms
      .pipe(
        switchMap((search) => {
          this.searching.set(!!search);
          if (!search) return EMPTY;
          return timer(300).pipe(
            switchMap(() =>
              this.api.get<Directory>('/user-directory', {
                role: 'CLIENT',
                status: 'active',
                search,
              }),
            ),
            catchError(() => {
              this.error.set('Não foi possível buscar clientes. Tente novamente.');
              return EMPTY;
            }),
            finalize(() => this.searching.set(false)),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((result) =>
        this.matches.set(result.items.filter((user) => user.role === 'CLIENT' && user.isActive)),
      );
    this.load();
  }

  search(term: string) {
    this.term = term;
    this.client.set(null);
    this.matches.set(null);
    this.error.set('');
    this.success.set('');
    this.terms.next(term.trim());
  }

  choose(user: Member) {
    this.client.set(user);
    this.term = user.name ? user.name + ' · ' + user.email : user.email;
    this.matches.set(null);
  }

  load(page = 1) {
    const limit = 20;
    this.listRequest?.unsubscribe();
    this.loading.set(true);
    this.listError.set('');
    this.listRequest = this.service
      .listSales({ page, limit })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (result) => {
          this.sales.set(Array.isArray(result) ? result : (result.items ?? result.data ?? []));
          this.page.set(page);
          this.pages.set(
            Array.isArray(result)
              ? 1
              : (result.meta?.totalPages ?? Math.ceil((result.total ?? 0) / limit)),
          );
        },
        error: () =>
          this.listError.set(
            'Não foi possível carregar o histórico. Clique em Atualizar para tentar novamente.',
          ),
      });
  }

  validAmount() {
    return Number.isSafeInteger(this.amount) && this.amount > 0;
  }

  sell() {
    const client = this.client();
    const creditAmount = this.amount;
    if (!client || this.saving() || !this.validAmount()) return;
    this.saving.set(true);
    this.error.set('');
    this.dialog
      .confirm({
        title: 'Confirmar venda',
        description: `Transferir ${creditAmount} ${creditAmount === 1 ? 'crédito' : 'créditos'} do estoque para ${this.term}?`,
        confirmLabel: 'Confirmar venda',
      })
      .pipe(
        switchMap((confirmed) =>
          confirmed ? this.service.sell({ clientId: client.id, creditAmount }) : EMPTY,
        ),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: () => {
          this.search('');
          this.amount = 1;
          this.success.set('Venda registrada para ' + client.email + '.');
          this.load();
        },
        error: (e: Error) => this.error.set(e.message || 'Não foi possível registrar a venda.'),
      });
  }
}
