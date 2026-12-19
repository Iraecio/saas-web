import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  HostListener,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize, forkJoin, of, Subscription } from 'rxjs';
import {
  CreditPackage,
  PackageQuery,
  PricingHistoryEvent,
  PricingOverview,
  PricingPreview,
} from '../../../../core/models/reseller-credit.model';
import { ResellerCreditService } from '../../services/reseller-credit';
import {
  DEFAULT_PACKAGE_QUERY,
  ResellerPricingQueryService,
} from '../../services/reseller-pricing-query';
import {
  formatMoneyInput,
  marginFor,
  parseMoneyToCents,
} from '../../services/reseller-pricing.presentation';
import { LucideRefreshCw } from '@lucide/angular';
import { UiDialogService, UiModalComponent } from '../../../../shared/ui/dialog/dialog';
import { UiLoaderComponent } from '../../../../shared/ui/loader/ui-loader';

interface PendingConfirmation {
  title: string;
  description: string;
  confirmLabel: string;
  tone: 'default' | 'danger';
  action: () => void;
}

@Component({
  selector: 'app-reseller-pricing',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    CurrencyPipe,
    DecimalPipe,
    DatePipe,
    LucideRefreshCw,
    UiLoaderComponent,
    UiModalComponent,
  ],
  styles: [
    `
      /* Aliases locais apontando para os tokens do sistema: o tema escuro vem deles. */
      :host {
        display: block;
        color: var(--ui-foreground);
        --surface: var(--ui-surface);
        --surface-subtle: var(--ui-surface-subtle);
        --border: var(--ui-border);
        --muted: var(--ui-muted);
        --accent: var(--ui-primary);
      }
      .panel {
        border: 1px solid var(--border);
        border-radius: var(--ui-radius-lg);
        background: var(--surface);
        box-shadow: var(--ui-shadow-card);
      }
      .metric-card {
        position: relative;
        min-height: 9.5rem;
        overflow: visible;
        padding: 1.15rem;
      }
      .metric-value {
        font-variant-numeric: tabular-nums;
        letter-spacing: -0.03em;
      }
      .field {
        width: 100%;
        min-height: 2.875rem;
        border: 1px solid color-mix(in srgb, var(--ui-border-strong) 55%, transparent);
        border-radius: var(--ui-radius-md);
        padding: 0.7rem 0.85rem;
        background: var(--surface);
        transition:
          border-color var(--ui-dur-hover) ease,
          box-shadow var(--ui-dur-hover) ease;
      }
      .field:focus {
        border-color: var(--ui-primary);
        outline: none;
        box-shadow: 0 0 0 3px color-mix(in srgb, var(--ui-focus) 28%, transparent);
      }
      .button {
        min-height: 44px;
        border-radius: var(--ui-radius-md);
        padding: 0.65rem 1rem;
        font-weight: 600;
        transition:
          transform var(--ui-dur-press) var(--ui-ease-out),
          background-color var(--ui-dur-hover) ease,
          border-color var(--ui-dur-hover) ease;
      }
      @media (prefers-reduced-motion: no-preference) {
        .button:active:not(:disabled) {
          transform: scale(0.97);
        }
      }
      .button:disabled {
        cursor: not-allowed;
        opacity: 0.45;
      }
      .primary {
        background: var(--ui-primary);
        color: var(--ui-primary-foreground);
      }
      .primary:hover:not(:disabled) {
        background: var(--ui-primary-hover);
      }
      .secondary {
        border: 1px solid color-mix(in srgb, var(--ui-border-strong) 45%, transparent);
        background: var(--surface);
      }
      .secondary:hover:not(:disabled) {
        background: var(--surface-subtle);
      }
      .icon-button {
        display: inline-grid;
        width: 1.35rem;
        height: 1.35rem;
        place-items: center;
        border-radius: 999px;
        background: var(--surface-subtle);
        color: var(--muted);
        font-size: 0.75rem;
        font-weight: 700;
        box-shadow: inset 0 0 0 1px var(--border);
      }
      /* Tooltip só ao repousar o mouse ou focar pelo teclado; nunca em toque. */
      .tooltip {
        position: relative;
      }
      .tooltip::after {
        position: absolute;
        z-index: 20;
        bottom: calc(100% + 0.5rem);
        left: 50%;
        width: max-content;
        max-width: 15rem;
        padding: 0.5rem 0.65rem;
        transform: translate(-50%, 0.25rem);
        border-radius: var(--ui-radius-sm);
        background: var(--ui-foreground);
        color: var(--ui-surface);
        content: attr(data-tooltip);
        font-size: 0.75rem;
        font-weight: 500;
        line-height: 1.35;
        opacity: 0;
        pointer-events: none;
        transition:
          opacity var(--ui-dur-popover) var(--ui-ease-out),
          transform var(--ui-dur-popover) var(--ui-ease-out);
      }
      .tooltip:focus-visible::after {
        transform: translate(-50%, 0);
        opacity: 1;
      }
      @media (hover: hover) and (pointer: fine) {
        .tooltip:hover::after {
          transform: translate(-50%, 0);
          opacity: 1;
        }
      }
      @media (width < 40rem) {
        .flex:has(> .tooltip) {
          position: relative;
        }
        .tooltip {
          position: static;
        }
        .tooltip::after {
          max-width: 100%;
        }
      }
      .status-dot {
        width: 0.45rem;
        height: 0.45rem;
        border-radius: 999px;
        background: currentColor;
      }
      .notice {
        border: 1px solid var(--border);
        border-left-width: 3px;
        border-radius: var(--ui-radius-md);
        background: var(--surface);
      }
      @media (max-width: 639px) {
        .metric-card {
          min-height: 8.5rem;
          padding: 1rem;
        }
      }
    `,
  ],
  template: `
    <div class="space-y-5" [attr.aria-busy]="loading()">
      <header class="flex flex-wrap items-center justify-between gap-3">
        <p class="text-sm text-muted">
          Defina o preço por crédito e os pacotes disponíveis para novas vendas.
        </p>
        <button
          class="button secondary inline-flex items-center justify-center gap-2"
          type="button"
          (click)="reload()"
          [disabled]="loading()"
        >
          <svg
            lucideRefreshCw
            class="size-4"
            [class.animate-spin]="loading()"
            aria-hidden="true"
          ></svg>
          {{ loading() ? 'Atualizando dados…' : 'Atualizar dados' }}
        </button>
      </header>

      @if (!online()) {
        <div role="alert" class="notice border-l-warning p-4 text-sm text-foreground">
          <b>Você está offline.</b> O rascunho continua nesta página, mas as alterações ficam
          bloqueadas até a conexão voltar.
        </div>
      }
      @if (message()) {
        <div aria-live="polite" class="notice border-l-success p-4 text-sm text-foreground">
          {{ message() }}
        </div>
      }
      @if (error()) {
        <div role="alert" class="notice border-l-danger p-4 text-sm text-foreground">
          <b>Não foi possível concluir.</b> {{ error() }}
          <button class="ml-2 underline" (click)="reload()">Tentar novamente</button>
        </div>
      }

      @if (loading() && !overview()) {
        <section
          class="grid min-[26rem]:grid-cols-2 gap-3 lg:grid-cols-4"
          aria-label="Carregando resumo"
        >
          @for (_ of [1, 2, 3, 4]; track _) {
            <div class="panel h-28 animate-pulse bg-surface-subtle"></div>
          }
        </section>
      } @else if (overview(); as data) {
        <section
          class="grid min-[26rem]:grid-cols-2 gap-3 lg:grid-cols-4"
          aria-label="Resumo financeiro"
        >
          <article class="panel metric-card">
            <div class="flex items-center gap-2">
              <p class="text-xs font-semibold text-muted sm:text-sm">Custo por crédito</p>
              <button
                type="button"
                class="icon-button tooltip"
                data-tooltip="Valor cobrado pela plataforma por cada crédito."
                aria-label="Sobre o custo por crédito"
              >
                ?
              </button>
            </div>
            <strong class="metric-value mt-5 block text-xl sm:text-2xl">{{
              data.platformCost.unitPriceCents / 100 | currency: 'BRL'
            }}</strong
            ><small class="text-muted">Definido pela plataforma</small>
          </article>
          <article class="panel metric-card">
            <p class="text-xs font-semibold text-muted sm:text-sm">Preço ao cliente</p>
            <strong class="metric-value mt-5 block text-xl sm:text-2xl">{{
              (data.config?.unitPriceCents ?? 0) / 100 | currency: 'BRL'
            }}</strong
            ><small class="text-muted">Aplicado às próximas vendas</small>
          </article>
          <article class="panel metric-card">
            <div class="flex items-center gap-2">
              <p class="text-xs font-semibold text-muted sm:text-sm">Margem unitária</p>
              <button
                type="button"
                class="icon-button tooltip"
                data-tooltip="Diferença entre seu preço de venda e o custo da plataforma."
                aria-label="Como a margem é calculada"
              >
                ?
              </button>
            </div>
            <strong
              class="metric-value mt-5 block text-xl sm:text-2xl"
              [class.text-danger]="(data.margin?.unitCents ?? 0) < 0"
              >{{ (data.margin?.unitCents ?? 0) / 100 | currency: 'BRL' }}</strong
            ><small class="text-muted"
              >{{ data.margin?.percent ?? 0 | number: '1.0-2' }}% sobre o custo</small
            >
          </article>
          <article class="panel metric-card">
            <p class="text-xs font-semibold text-muted sm:text-sm">Canal de venda</p>
            <strong class="mt-5 flex items-center gap-2 text-xl"
              ><span
                class="status-dot"
                [class.text-success]="data.config?.allowDirectPurchase"
                [class.text-muted]="!data.config?.allowDirectPurchase"
              ></span
              >{{ data.config?.allowDirectPurchase ? 'Ativo' : 'Suspenso' }}</strong
            ><small class="text-muted">{{ data.activePackageCount }} pacotes ativos</small>
          </article>
        </section>
      }

      <section class="grid items-start gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(18rem,.75fr)]">
        <form
          class="panel space-y-5 p-5 sm:p-6"
          [formGroup]="pricingForm"
          (ngSubmit)="requestPreview()"
        >
          <div>
            <h2 class="text-xl font-bold">Preço unitário</h2>
            <p class="mt-1 text-sm text-muted">O novo valor não altera vendas já realizadas.</p>
          </div>
          <label class="block"
            ><span class="mb-1 block font-semibold">Preço ao cliente (R$)</span
            ><input
              class="field"
              formControlName="price"
              inputmode="decimal"
              placeholder="0,00"
              aria-describedby="price-help price-error"
            /><small id="price-help" class="mt-1.5 block text-muted"
              >Mínimo recomendado: custo vigente de
              {{ (overview()?.platformCost?.unitPriceCents ?? 0) / 100 | currency: 'BRL' }}.</small
            ></label
          >
          @if (pricingForm.controls.price.touched && pricingForm.controls.price.invalid) {
            <p id="price-error" class="text-sm text-danger">
              Informe um valor válido maior que zero.
            </p>
          }
          <label class="flex min-h-12 items-start gap-3 rounded-xl border border-border p-3"
            ><input
              class="mt-1 size-5"
              type="checkbox"
              formControlName="allowDirectPurchase"
            /><span
              ><b>Permitir compra direta</b
              ><small class="block text-muted"
                >Quando suspenso, novas compras diretas ficam indisponíveis.</small
              ></span
            ></label
          >
          <div class="rounded-xl bg-surface-subtle p-4">
            <div class="flex items-center gap-2">
              <p class="text-sm font-medium">Estimativa imediata</p>
              <button
                type="button"
                class="icon-button tooltip"
                data-tooltip="A confirmação usa uma nova validação do servidor com o custo mais recente."
                aria-label="Sobre esta estimativa"
              >
                ?
              </button>
            </div>
            <p class="metric-value mt-2 text-lg font-bold">
              Margem: {{ draftMargin().cents / 100 | currency: 'BRL' }} ·
              {{ draftMargin().percent ?? 0 | number: '1.0-2' }}%
            </p>
          </div>
          <button
            class="button primary w-full sm:w-auto"
            [disabled]="pricingForm.invalid || saving() || !online()"
          >
            {{ saving() ? 'Preparando…' : 'Revisar alteração' }}
          </button>
        </form>

        <aside class="panel p-5 sm:p-6 lg:sticky lg:top-6">
          <p class="text-sm font-medium text-muted">Antes de publicar</p>
          <h2 class="mt-1 text-xl font-bold tracking-tight">Uma mudança segura em 3 passos</h2>
          <ol class="mt-5 space-y-5 text-sm">
            <li class="grid grid-cols-[2rem_1fr] gap-3">
              <span
                class="grid size-8 place-items-center rounded-lg text-xs font-bold bg-brand text-brand-foreground hover:bg-brand-hover"
                >1</span
              ><span
                ><b>Confira o custo</b><br /><span class="text-muted"
                  >Ele define o limite para proteger sua margem.</span
                ></span
              >
            </li>
            <li class="grid grid-cols-[2rem_1fr] gap-3">
              <span
                class="grid size-8 place-items-center rounded-md bg-surface-subtle text-xs font-semibold"
                >2</span
              ><span
                ><b>Revise a prévia</b><br /><span class="text-muted"
                  >O servidor recalcula tudo com os dados mais recentes.</span
                ></span
              >
            </li>
            <li class="grid grid-cols-[2rem_1fr] gap-3">
              <span
                class="grid size-8 place-items-center rounded-md bg-surface-subtle text-xs font-semibold"
                >3</span
              ><span
                ><b>Confirme a publicação</b><br /><span class="text-muted"
                  >Somente novas vendas recebem o novo preço.</span
                ></span
              >
            </li>
          </ol>
        </aside>
      </section>

      <section class="panel overflow-hidden">
        <div class="border-b border-border p-5 sm:p-6">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 class="text-xl font-bold">Pacotes de créditos</h2>
              <p class="mt-1 text-sm text-muted">Ofertas com preço total próprio.</p>
            </div>
            <button
              class="button primary inline-flex items-center gap-2"
              type="button"
              (click)="packageEditor.set(!packageEditor())"
              [attr.aria-expanded]="packageEditor()"
            >
              <span aria-hidden="true">{{ packageEditor() ? '×' : '+' }}</span
              >{{ packageEditor() ? 'Fechar criação' : 'Novo pacote' }}
            </button>
          </div>
          @if (packageEditor()) {
            <form
              class="mt-5 grid gap-4 rounded-xl bg-surface-subtle p-4 sm:grid-cols-2 lg:grid-cols-4"
              [formGroup]="packageForm"
              (ngSubmit)="createPackage()"
            >
              <label
                >Nome<input
                  class="field"
                  formControlName="name"
                  placeholder="Ex.: Essencial" /></label
              ><label
                >Créditos<input
                  class="field"
                  type="number"
                  formControlName="credits"
                  min="1" /></label
              ><label
                >Preço total (R$)<input
                  class="field"
                  formControlName="price"
                  inputmode="decimal"
                  placeholder="0,00" /></label
              ><button class="button primary self-end" [disabled]="packageForm.invalid || saving()">
                Criar pacote
              </button>
            </form>
          }
          <form
            class="mt-5 grid gap-3 sm:grid-cols-[1fr_auto_auto]"
            [formGroup]="filterForm"
            (ngSubmit)="applyFilters()"
          >
            <label
              ><span class="sr-only">Buscar pacotes</span
              ><input
                class="field"
                formControlName="q"
                placeholder="Buscar por nome ou quantidade" /></label
            ><label
              ><span class="sr-only">Status</span
              ><select class="field" formControlName="status">
                <option value="all">Todos</option>
                <option value="active">Ativos</option>
                <option value="inactive">Inativos</option>
              </select></label
            ><button class="button secondary" [disabled]="loading()">Aplicar filtros</button>
          </form>
        </div>

        @if (loading() && !packages().length) {
          <p class="p-5 text-muted" role="status">Carregando pacotes…</p>
        } @else if (!packages().length && !error()) {
          <div class="p-10 text-center">
            <h3 class="font-bold">Nenhum pacote encontrado</h3>
            <p class="mt-1 text-muted">Crie o primeiro pacote ou ajuste os filtros.</p>
          </div>
        }
        @if (selected().length) {
          <div
            class="flex flex-wrap items-center gap-3 border-b border-border bg-surface-subtle p-4 text-foreground"
          >
            <b>{{ selected().length }} selecionado(s)</b
            ><button class="button secondary" (click)="bulkAction('ACTIVATE')">
              Ativar em lote</button
            ><button class="button secondary" (click)="bulkAction('DEACTIVATE')">
              Desativar em lote</button
            ><button class="ml-auto underline" (click)="selected.set([])">Limpar</button>
          </div>
        }
        <div class="hidden overflow-x-auto md:block">
          <table class="w-full text-left">
            <thead class="bg-surface-subtle text-sm">
              <tr>
                <th class="p-4"><span class="sr-only">Selecionar</span></th>
                <th class="p-4">Pacote</th>
                <th class="p-4">Créditos</th>
                <th class="p-4">Preço total</th>
                <th class="p-4">Por crédito</th>
                <th class="p-4">Margem estimada</th>
                <th class="p-4">Status</th>
                <th class="p-4"><span class="sr-only">Ações</span></th>
              </tr>
            </thead>
            <tbody>
              @for (p of packages(); track p.id) {
                <tr class="border-t border-border transition-colors hover:bg-surface-subtle">
                  <td class="p-4">
                    <input
                      type="checkbox"
                      [checked]="selected().includes(p.id)"
                      (change)="selectPackage(p.id)"
                      [attr.aria-label]="'Selecionar ' + (p.name || 'pacote ' + p.creditAmount)"
                    />
                  </td>
                  <td class="p-4 font-semibold">{{ p.name || 'Pacote ' + p.creditAmount }}</td>
                  <td class="p-4">{{ p.creditAmount }}</td>
                  <td class="p-4">{{ p.priceCents / 100 | currency: 'BRL' }}</td>
                  <td class="p-4">{{ p.priceCents / p.creditAmount / 100 | currency: 'BRL' }}</td>
                  <td class="p-4">{{ packageMargin(p) / 100 | currency: 'BRL' }}</td>
                  <td class="p-4">
                    <span class="inline-flex items-center gap-2 text-sm font-medium"
                      ><span
                        class="status-dot"
                        [class.text-success]="p.isActive"
                        [class.text-muted]="!p.isActive"
                      ></span
                      >{{ p.isActive ? 'Ativo' : 'Inativo' }}</span
                    >
                  </td>
                  <td class="p-4">
                    <button class="button secondary" (click)="togglePackage(p)">
                      {{ p.isActive ? 'Desativar' : 'Ativar' }}
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <div class="grid gap-3 p-4 md:hidden">
          @for (p of packages(); track p.id) {
            <article class="rounded-xl border border-border bg-surface-subtle p-4">
              <div class="flex justify-between gap-3">
                <div>
                  <h3 class="font-bold">{{ p.name || 'Pacote ' + p.creditAmount }}</h3>
                  <p class="text-sm">{{ p.creditAmount }} créditos</p>
                </div>
                <span class="inline-flex items-center gap-2 text-sm font-medium"
                  ><span
                    class="status-dot"
                    [class.text-success]="p.isActive"
                    [class.text-muted]="!p.isActive"
                  ></span
                  >{{ p.isActive ? 'Ativo' : 'Inativo' }}</span
                >
              </div>
              <p class="mt-4 text-xl font-semibold tabular-nums">
                {{ p.priceCents / 100 | currency: 'BRL' }}
              </p>
              <p class="text-sm text-muted">
                Margem estimada {{ packageMargin(p) / 100 | currency: 'BRL' }}
              </p>
              <button class="button secondary mt-4 w-full" (click)="togglePackage(p)">
                {{ p.isActive ? 'Desativar' : 'Ativar' }}
              </button>
            </article>
          }
        </div>
        @if (packageMeta().totalPages > 1) {
          <footer class="flex items-center justify-between border-t border-border p-4">
            <button
              class="button secondary"
              [disabled]="query().page <= 1"
              (click)="changePage(-1)"
            >
              Anterior</button
            ><span>Página {{ query().page }} de {{ packageMeta().totalPages }}</span
            ><button
              class="button secondary"
              [disabled]="query().page >= packageMeta().totalPages"
              (click)="changePage(1)"
            >
              Próxima
            </button>
          </footer>
        }
      </section>

      <section class="panel p-5">
        <h2 class="text-xl font-bold">Histórico recente</h2>
        @if (!history().length) {
          <p class="mt-4 text-muted">As alterações confirmadas aparecerão aqui.</p>
        } @else {
          <ul class="mt-4 divide-y divide-border">
            @for (event of history(); track event.id) {
              <li class="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                <span
                  ><b>{{ event.action }}</b> · {{ event.targetType }}</span
                ><time>{{ event.createdAt | date: 'short' }}</time>
              </li>
            }
          </ul>
        }
      </section>
    </div>

    <ui-modal
      [open]="previewOpen()"
      title="Confirmar novo preço?"
      description="A alteração afeta somente vendas futuras."
      (closed)="closePreview()"
    >
      @if (preview(); as item) {
        <dl class="grid grid-cols-2 gap-4">
          <div>
            <dt class="text-sm text-muted">Preço anterior</dt>
            <dd class="font-semibold tabular-nums">
              {{ (item.before?.unitPriceCents ?? 0) / 100 | currency: 'BRL' }}
            </dd>
          </div>
          <div>
            <dt class="text-sm text-muted">Novo preço</dt>
            <dd class="font-semibold tabular-nums">
              {{ item.after.unitPriceCents / 100 | currency: 'BRL' }}
            </dd>
          </div>
          <div>
            <dt class="text-sm text-muted">Custo vigente</dt>
            <dd class="font-semibold tabular-nums">
              {{ item.cost.unitPriceCents / 100 | currency: 'BRL' }}
            </dd>
          </div>
          <div>
            <dt class="text-sm text-muted">Nova margem</dt>
            <dd class="font-semibold tabular-nums" [class.text-danger]="item.margin.unitCents < 0">
              {{ item.margin.unitCents / 100 | currency: 'BRL' }}
            </dd>
          </div>
        </dl>
      }
      <footer uiModalFooter class="ui-dialog__footer">
        <button type="button" class="btn-ghost" [disabled]="saving()" (click)="closePreview()">
          Voltar e revisar
        </button>
        <button
          type="button"
          class="btn-primary"
          [disabled]="saving()"
          [attr.aria-busy]="saving() || null"
          (click)="confirmPricing()"
        >
          @if (saving()) {
            <ui-loader size="sm" />
            Salvando…
          } @else {
            Confirmar alteração
          }
        </button>
      </footer>
    </ui-modal>
  `,
})
export class ResellerPricingPage {
  private readonly service = inject(ResellerCreditService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly queryService = inject(ResellerPricingQueryService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(UiDialogService);
  private request?: Subscription;
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly online = signal(typeof navigator === 'undefined' ? true : navigator.onLine);
  readonly error = signal('');
  readonly message = signal('');
  readonly overview = signal<PricingOverview | null>(null);
  readonly packages = signal<CreditPackage[]>([]);
  readonly history = signal<PricingHistoryEvent[]>([]);
  readonly preview = signal<PricingPreview | null>(null);
  readonly previewOpen = signal(false);
  readonly packageEditor = signal(false);
  readonly selected = signal<string[]>([]);
  readonly query = signal<PackageQuery>(DEFAULT_PACKAGE_QUERY);
  readonly packageMeta = signal({ total: 0, totalPages: 0 });
  readonly pricingForm = new FormGroup({
    price: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    allowDirectPurchase: new FormControl(false, { nonNullable: true }),
  });
  readonly filterForm = new FormGroup({
    q: new FormControl('', { nonNullable: true }),
    status: new FormControl<'all' | 'active' | 'inactive'>('all', { nonNullable: true }),
  });
  readonly packageForm = new FormGroup({
    name: new FormControl('', { nonNullable: true }),
    credits: new FormControl(10, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1)],
    }),
    price: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });
  readonly priceDraft = signal('');
  readonly draftMargin = computed(() =>
    marginFor(
      parseMoneyToCents(this.priceDraft()),
      this.overview()?.platformCost.unitPriceCents ?? 0,
    ),
  );

  constructor() {
    this.route.queryParams.pipe(takeUntilDestroyed()).subscribe((params) => {
      const query = this.queryService.fromParams(params);
      this.query.set(query);
      this.filterForm.patchValue({ q: query.q, status: query.status });
      this.selected.set([]);
      this.packages.set([]);
      this.packageMeta.set({ total: 0, totalPages: 0 });
      this.reload(!!this.overview() && !this.loading());
    });
    this.pricingForm.controls.price.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => this.priceDraft.set(value));
  }
  @HostListener('window:online')
  handleOnline() {
    this.online.set(true);
  }
  @HostListener('window:offline')
  handleOffline() {
    this.online.set(false);
  }
  reload(packagesOnly = false) {
    this.request?.unsubscribe();
    this.loading.set(true);
    this.error.set('');
    this.request = forkJoin({
      overview: packagesOnly ? of(null) : this.service.getPricingOverview(),
      packages: this.service.listPackages(this.query()),
      history: packagesOnly ? of(null) : this.service.listPricingHistory(),
    })
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ overview, packages, history }) => {
          this.packages.set(packages.items);
          this.packageMeta.set({
            total: packages.meta.total,
            totalPages: packages.meta.totalPages,
          });
          if (!overview || !history) return;
          this.overview.set(overview);
          this.history.set(history.items);
          if (!this.pricingForm.dirty)
            this.pricingForm.patchValue({
              price: formatMoneyInput(overview.config?.unitPriceCents ?? 0),
              allowDirectPurchase: overview.config?.allowDirectPurchase ?? false,
            });
        },
        error: (error) => this.error.set(error.message),
      });
  }
  requestPreview() {
    this.pricingForm.markAllAsTouched();
    if (this.pricingForm.invalid) return;
    this.saving.set(true);
    this.error.set('');
    this.service
      .previewPricing({
        unitPriceCents: parseMoneyToCents(this.pricingForm.controls.price.value),
        allowDirectPurchase: this.pricingForm.controls.allowDirectPurchase.value,
        expectedVersion: this.overview()?.config?.version ?? 0,
      })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (value) => {
          this.preview.set(value);
          this.previewOpen.set(true);
        },
        error: (error) => this.error.set(error.message),
      });
  }
  confirmPricing() {
    const preview = this.preview();
    if (!preview || this.saving()) return;
    this.saving.set(true);
    this.service
      .confirmPricing(preview.previewId)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.previewOpen.set(false);
          this.pricingForm.markAsPristine();
          this.message.set('Preço e disponibilidade atualizados com sucesso.');
          this.reload();
        },
        error: (error) => {
          this.previewOpen.set(false);
          this.error.set(error.message);
          this.reload();
        },
      });
  }
  createPackage() {
    if (this.packageForm.invalid) return;
    this.saving.set(true);
    this.service
      .createPackage({
        name: this.packageForm.controls.name.value,
        creditAmount: this.packageForm.controls.credits.value,
        priceCents: parseMoneyToCents(this.packageForm.controls.price.value),
        expectedPricingVersion: this.overview()?.config?.version ?? 0,
      })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.packageForm.reset({ name: '', credits: 10, price: '' });
          this.packageEditor.set(false);
          this.message.set('Pacote criado com sucesso.');
          this.reload();
        },
        error: (error) => this.error.set(error.message),
      });
  }
  togglePackage(pkg: CreditPackage) {
    const packageName = pkg.name || `Pacote ${pkg.creditAmount}`;
    this.askConfirmation({
      title: `${pkg.isActive ? 'Desativar' : 'Ativar'} ${packageName}?`,
      description: pkg.isActive
        ? 'O pacote deixará de aparecer para novas compras. Vendas já concluídas não serão alteradas.'
        : 'O pacote ficará disponível imediatamente para novas compras com o preço configurado.',
      confirmLabel: pkg.isActive ? 'Desativar pacote' : 'Ativar pacote',
      tone: pkg.isActive ? 'danger' : 'default',
      action: () => this.executePackageToggle(pkg),
    });
  }
  private executePackageToggle(pkg: CreditPackage) {
    this.saving.set(true);
    this.service
      .togglePackage(pkg.id, !pkg.isActive, pkg.version)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.message.set('Status do pacote atualizado.');
          this.reload();
        },
        error: (error) => {
          this.error.set(error.message);
          this.reload();
        },
      });
  }
  selectPackage(id: string) {
    this.selected.update((ids) =>
      ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id],
    );
  }
  bulkAction(action: 'ACTIVATE' | 'DEACTIVATE') {
    const ids = this.selected();
    if (!ids.length) return;
    this.saving.set(true);
    this.service.previewPackageBulk(action, ids).subscribe({
      next: (preview) => {
        if (!preview.eligible.length) {
          this.saving.set(false);
          this.error.set('Nenhum dos pacotes selecionados pode receber esta alteração.');
          return;
        }
        this.saving.set(false);
        this.askConfirmation({
          title:
            action === 'ACTIVATE'
              ? 'Ativar pacotes selecionados?'
              : 'Desativar pacotes selecionados?',
          description: `${preview.eligible.length} pacote(s) estão elegíveis. ${preview.ineligible.length ? `${preview.ineligible.length} não serão alterados.` : 'Todos os itens selecionados serão alterados.'}`,
          confirmLabel: action === 'ACTIVATE' ? 'Ativar pacotes' : 'Desativar pacotes',
          tone: action === 'ACTIVATE' ? 'default' : 'danger',
          action: () => this.executeBulkPreview(preview.previewId),
        });
      },
      error: (error) => {
        this.saving.set(false);
        this.error.set(error.message);
      },
    });
  }
  private executeBulkPreview(previewId: string) {
    this.saving.set(true);
    this.service
      .executePackageBulk(previewId)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (result) => {
          this.selected.set([]);
          this.message.set(
            `${result.results.filter((item) => item.success).length} pacote(s) atualizado(s).`,
          );
          this.reload();
        },
        error: (error) => this.error.set(error.message),
      });
  }
  private askConfirmation(confirmation: PendingConfirmation) {
    this.dialog
      .confirm({
        title: confirmation.title,
        description: confirmation.description,
        confirmLabel: confirmation.confirmLabel,
        destructive: confirmation.tone === 'danger',
      })
      .subscribe((confirmed) => {
        if (confirmed && !this.saving()) confirmation.action();
      });
  }
  closePreview() {
    if (!this.saving()) this.previewOpen.set(false);
  }
  applyFilters() {
    this.syncQuery({ ...this.query(), ...this.filterForm.getRawValue(), page: 1 });
  }
  changePage(delta: number) {
    this.syncQuery({ ...this.query(), page: this.query().page + delta });
  }
  private syncQuery(query: PackageQuery) {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: this.queryService.toParams(query),
    });
  }
  packageMargin(pkg: CreditPackage) {
    return pkg.priceCents - (this.overview()?.platformCost.unitPriceCents ?? 0) * pkg.creditAmount;
  }
}
