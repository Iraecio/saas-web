import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Subject, debounceTime, forkJoin, Subscription } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NotificationService } from '../../../../core/services/notification';

import { ProfessionalService } from '../../services/professional';
import { Professional } from '../../../../core/models/professional.model';
import { ServiceScope } from '../../../../core/models/service.model';

type Tab = 'voice-actors' | 'producers';

@Component({
  selector: 'app-professionals-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <div class="space-y-6">
      <header
        class="flex flex-col gap-5 border-b border-border pb-6 lg:flex-row lg:items-end lg:justify-between"
      >
        <div>
          <h2 class="text-xl font-bold text-foreground">Catálogo profissional</h2>
          <p class="mt-2 max-w-2xl text-sm leading-6 text-muted sm:text-base">
            Escolha os profissionais disponíveis para contratação.
          </p>
        </div>
        <div class="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            class="btn-secondary min-h-11"
            (click)="settingsOpen.set(!settingsOpen())"
            [attr.aria-expanded]="settingsOpen()"
          >
            Publicação do catálogo
          </button>
        </div>
      </header>

      @if (settingsOpen()) {
        <section class="rounded-2xl bg-surface p-5 ring-1 ring-border sm:p-6">
          <div class="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 class="text-lg font-semibold">Quem aparece para seus clientes</h2>
              <p class="mt-1 max-w-2xl text-sm text-muted">
                Publique profissionais individualmente na lista ou aplique uma ação em todos os
                {{ tab() === 'voice-actors' ? 'locutores' : 'produtores' }} do escopo selecionado,
                em todas as páginas. Limpe a busca e a visibilidade para usar ações em massa.
              </p>
            </div>
            <button
              type="button"
              class="text-sm font-medium underline underline-offset-4"
              (click)="settingsOpen.set(false)"
            >
              Fechar
            </button>
          </div>
          <div
            class="mt-5 flex flex-col gap-3 rounded-xl bg-surface-subtle p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p class="text-sm font-semibold">Ação rápida</p>
              <p class="text-xs text-muted">
                {{
                  scopeFilter() === 'GLOBAL'
                    ? 'Somente profissionais da plataforma'
                    : scopeFilter() === 'PARTICULAR'
                      ? 'Somente profissionais da sua revenda'
                      : 'Profissionais da plataforma e da sua revenda'
                }}
              </p>
            </div>
            <div class="flex gap-2">
              <button
                type="button"
                class="btn-secondary inline-flex min-h-11 items-center justify-center gap-2"
                [disabled]="publishing() || !!term() || !!visibility()"
                (click)="setAllVisible(false)"
              >
                <svg
                  aria-hidden="true"
                  class="size-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                >
                  <path d="M3 3l18 18" />
                  <path d="M10.6 10.7a2 2 0 002.7 2.7" />
                  <path
                    d="M9.9 4.2A10.8 10.8 0 0112 4c5.5 0 9 5 9 5a16 16 0 01-2.1 2.7M6.6 6.6C4.3 8.1 3 10 3 10s3.5 5 9 5a10 10 0 004.1-.8"
                  />
                </svg>
                Ocultar todos</button
              ><button
                type="button"
                class="btn-primary inline-flex min-h-11 items-center justify-center gap-2"
                [disabled]="publishing() || !!term() || !!visibility()"
                (click)="setAllVisible(true)"
              >
                <svg
                  aria-hidden="true"
                  class="size-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                >
                  <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" />
                  <circle cx="12" cy="12" r="2.5" />
                </svg>
                Mostrar todos
              </button>
            </div>
          </div>
        </section>
      }

      <section
        class="flex flex-col gap-3 rounded-2xl bg-surface p-3 ring-1 ring-border sm:flex-row sm:items-center sm:justify-between"
        aria-label="Filtros"
      >
        <div
          class="grid grid-cols-2 rounded-xl bg-surface-subtle p-1"
          role="tablist"
          aria-label="Tipo de profissional"
        >
          <button
            type="button"
            role="tab"
            class="min-h-11 rounded-lg px-4 text-sm font-medium transition-colors"
            [class.bg-surface]="tab() === 'voice-actors'"
            [class.shadow-sm]="tab() === 'voice-actors'"
            [attr.aria-selected]="tab() === 'voice-actors'"
            (click)="setTab('voice-actors')"
          >
            Locutores
          </button>
          <button
            type="button"
            role="tab"
            class="min-h-11 rounded-lg px-4 text-sm font-medium transition-colors"
            [class.bg-surface]="tab() === 'producers'"
            [class.shadow-sm]="tab() === 'producers'"
            [attr.aria-selected]="tab() === 'producers'"
            (click)="setTab('producers')"
          >
            Produtores
          </button>
        </div>
        <label class="flex items-center gap-3 sm:w-auto">
          <span class="text-sm font-medium text-muted">Escopo</span>
          <select
            class="form-input min-h-11 flex-1 sm:w-52"
            [value]="scopeFilter()"
            (change)="onScope($any($event.target).value)"
          >
            <option value="">Toda a rede</option>
            <option value="GLOBAL">Globais</option>
            <option value="PARTICULAR">Minha revenda</option>
          </select>
        </label>
      </section>

      <section
        class="grid gap-3 rounded-2xl bg-surface p-4 ring-1 ring-border sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto] items-end"
        aria-label="Busca no catálogo"
      >
        <label
          ><span class="form-label">Buscar por nome</span>
          <input
            class="form-input w-full"
            type="search"
            maxlength="120"
            placeholder="Nome do profissional"
            [value]="term()"
            (input)="term.set($any($event.target).value); searches.next(term())"
          />
        </label>
        <label
          ><span class="form-label">Visibilidade</span>
          <select
            class="form-input w-full"
            [value]="visibility()"
            (change)="visibility.set($any($event.target).value); restart()"
          >
            <option value="">Todos</option>
            <option value="visible">Visíveis</option>
            <option value="hidden">Ocultos</option>
          </select>
        </label>
        <label
          ><span class="form-label">Ordenar por</span>
          <select
            class="form-input w-full"
            [value]="sort()"
            (change)="sort.set($any($event.target).value); restart()"
          >
            <option value="recent">Mais recentes</option>
            <option value="asc">Nome A–Z</option>
            <option value="desc">Nome Z–A</option>
          </select>
        </label>
        <button class="btn-secondary min-h-11" (click)="clearFilter()">Limpar filtros</button>
      </section>
      @if (!loading() && !error()) {
        <p class="text-sm text-muted" role="status">
          <strong class="text-foreground"
            >{{ total() }} {{ total() === 1 ? 'resultado' : 'resultados' }}</strong
          >
          @if (total()) {
            <span class="ml-2 inline-flex flex-wrap gap-x-3">
              <span>Nesta página:</span>
              <span class="text-success">{{ visibleCount() }} visíveis</span>
              <span>{{ hiddenCount() }} ocultos</span>
              <span>{{ particularCount() }} da revenda</span>
              <span>{{ globalCount() }} globais</span>
            </span>
          }
        </p>
      }
      @if (error()) {
        <div
          role="alert"
          class="rounded-2xl border border-danger/30 bg-danger-subtle p-5 text-sm text-danger"
        >
          <p class="font-semibold">Não foi possível carregar os profissionais</p>
          <p class="mt-1">{{ error() }}</p>
          <button class="mt-3 font-semibold underline underline-offset-4" (click)="load()">
            Tentar novamente
          </button>
        </div>
      } @else if (loading()) {
        <div class="space-y-3" aria-label="Carregando profissionais">
          @for (_ of [1, 2, 3, 4, 5]; track $index) {
            <div class="h-20 animate-pulse rounded-2xl bg-border/60"></div>
          }
        </div>
      } @else if (professionals().length === 0) {
        <div class="rounded-2xl border border-dashed border-border px-6 py-14 text-center">
          <h2 class="font-semibold">Nenhum profissional encontrado</h2>
          <p class="mt-1 text-sm text-muted">
            Altere o tipo ou o escopo selecionado para ampliar a busca.
          </p>
          <button class="btn-secondary mt-5" type="button" (click)="clearFilter()">
            Mostrar toda a rede
          </button>
        </div>
      } @else {
        <div class="hidden overflow-hidden rounded-2xl ring-1 ring-border md:block">
          <table class="w-full text-left text-sm">
            <thead class="bg-surface-subtle text-xs text-muted">
              <tr>
                <th class="px-5 py-3 font-medium">Profissional</th>
                <th class="px-4 py-3 font-medium">Escopo</th>
                <th class="px-4 py-3 font-medium">Verificação</th>
                <th class="px-5 py-3 text-right font-medium">Visível ao cliente</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border bg-surface">
              @for (p of professionals(); track p.id) {
                <tr class="transition-colors hover:bg-surface-subtle">
                  <td class="px-5 py-4">
                    <div class="flex items-center gap-3">
                      <div
                        class="grid size-10 place-items-center rounded-xl bg-surface-subtle font-semibold"
                      >
                        {{ initials(p.name) }}
                      </div>
                      <div>
                        <p class="font-semibold text-foreground">
                          @if (p.scope === 'PARTICULAR' && p.userId) {
                            <a
                              class="text-brand hover:underline"
                              [routerLink]="['/admin/users', p.userId]"
                              [queryParams]="{ tab: 'catalog' }"
                              >{{ p.name }}</a
                            >
                          } @else {
                            {{ p.name }}
                          }
                        </p>
                        <p class="text-xs text-muted">
                          {{ p.email || (tab() === 'voice-actors' ? 'Locutor(a)' : 'Produtor(a)') }}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td class="px-4 py-4">
                    <span class="inline-flex items-center gap-2"
                      ><span
                        class="size-1.5 rounded-full"
                        [class.bg-success]="p.scope === 'PARTICULAR'"
                        [class.bg-border-strong]="p.scope === 'GLOBAL'"
                      ></span
                      >{{ p.scope === 'GLOBAL' ? 'Global' : 'Minha revenda' }}</span
                    >
                  </td>
                  <td class="px-4 py-4">{{ verificationLabel(p.verificationStatus) }}</td>
                  <td class="px-5 py-4 text-right">
                    <button
                      type="button"
                      class="inline-flex min-h-12 min-w-48 items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors"
                      [class.border-success/30]="isVisible(p)"
                      [class.bg-success-subtle]="isVisible(p)"
                      [class.text-success]="isVisible(p)"
                      [class.border-border]="!isVisible(p)"
                      [class.bg-surface-subtle]="!isVisible(p)"
                      [class.text-muted]="!isVisible(p)"
                      [disabled]="publishing()"
                      (click)="toggleVisibility(p, !isVisible(p))"
                      [attr.aria-label]="
                        (isVisible(p) ? 'Ocultar ' : 'Mostrar ') + p.name + ' aos clientes'
                      "
                    >
                      @if (isVisible(p)) {
                        <svg
                          aria-hidden="true"
                          class="size-5 shrink-0"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="1.8"
                        >
                          <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" />
                          <circle cx="12" cy="12" r="2.5" /></svg
                        ><span
                          ><b class="block text-sm">Visível ao cliente</b
                          ><small class="block opacity-70">Clique para ocultar</small></span
                        >
                      } @else {
                        <svg
                          aria-hidden="true"
                          class="size-5 shrink-0"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="1.8"
                        >
                          <path d="M3 3l18 18" />
                          <path d="M10.6 10.7a2 2 0 002.7 2.7" />
                          <path
                            d="M9.9 4.2A10.8 10.8 0 0112 4c5.5 0 9 5 9 5a16 16 0 01-2.1 2.7M6.6 6.6C4.3 8.1 3 10 3 10s3.5 5 9 5a10 10 0 004.1-.8"
                          /></svg
                        ><span
                          ><b class="block text-sm">Oculto do cliente</b
                          ><small class="block opacity-70">Clique para publicar</small></span
                        >
                      }
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <div class="grid gap-3 md:hidden">
          @for (p of professionals(); track p.id) {
            <article class="rounded-2xl bg-surface p-5 ring-1 ring-border">
              <div class="flex items-start gap-3">
                <div
                  class="grid size-11 place-items-center rounded-xl bg-surface-subtle font-semibold"
                >
                  {{ initials(p.name) }}
                </div>
                <div class="min-w-0 flex-1">
                  <h2 class="truncate font-semibold">
                    @if (p.scope === 'PARTICULAR' && p.userId) {
                      <a
                        class="text-brand hover:underline"
                        [routerLink]="['/admin/users', p.userId]"
                        [queryParams]="{ tab: 'catalog' }"
                        >{{ p.name }}</a
                      >
                    } @else {
                      {{ p.name }}
                    }
                  </h2>
                  <p class="text-sm text-muted">
                    {{ tab() === 'voice-actors' ? 'Locutor(a)' : 'Produtor(a)' }}
                  </p>
                </div>
                <span class="text-xs font-medium">{{
                  p.scope === 'GLOBAL' ? 'Global' : 'Minha rede'
                }}</span>
              </div>
              <div class="my-4 border-y border-border py-3 text-sm">
                <span class="text-muted">Verificação</span
                ><span class="float-right font-medium">{{
                  verificationLabel(p.verificationStatus)
                }}</span>
              </div>
              <button
                type="button"
                class="flex min-h-14 w-full items-center gap-3 rounded-xl border px-4 text-left"
                [class.border-success/30]="isVisible(p)"
                [class.bg-success-subtle]="isVisible(p)"
                [class.text-success]="isVisible(p)"
                [class.border-border]="!isVisible(p)"
                [class.bg-surface-subtle]="!isVisible(p)"
                [class.text-muted]="!isVisible(p)"
                [disabled]="publishing()"
                (click)="toggleVisibility(p, !isVisible(p))"
                [attr.aria-label]="
                  (isVisible(p) ? 'Ocultar ' : 'Mostrar ') + p.name + ' aos clientes'
                "
              >
                @if (isVisible(p)) {
                  <svg
                    aria-hidden="true"
                    class="size-5 shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                  >
                    <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" />
                    <circle cx="12" cy="12" r="2.5" /></svg
                  ><span
                    ><b class="block text-sm">Visível ao cliente</b
                    ><small class="opacity-70">Toque para ocultar</small></span
                  >
                } @else {
                  <svg
                    aria-hidden="true"
                    class="size-5 shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                  >
                    <path d="M3 3l18 18" />
                    <path d="M10.6 10.7a2 2 0 002.7 2.7" />
                    <path
                      d="M9.9 4.2A10.8 10.8 0 0112 4c5.5 0 9 5 9 5a16 16 0 01-2.1 2.7M6.6 6.6C4.3 8.1 3 10 3 10s3.5 5 9 5a10 10 0 004.1-.8"
                    /></svg
                  ><span
                    ><b class="block text-sm">Oculto do cliente</b
                    ><small class="opacity-70">Toque para publicar</small></span
                  >
                }
              </button>
            </article>
          }
        </div>

        @if (totalPages() > 1) {
          <nav class="flex items-center justify-between" aria-label="Paginação">
            <p class="text-sm text-muted">Página {{ page() }} de {{ totalPages() }}</p>
            <div class="flex gap-2">
              <button
                class="btn-secondary min-h-11"
                [disabled]="page() === 1"
                (click)="changePage(-1)"
              >
                Anterior</button
              ><button
                class="btn-secondary min-h-11"
                [disabled]="page() === totalPages()"
                (click)="changePage(1)"
              >
                Próxima
              </button>
            </div>
          </nav>
        }
      }
    </div>
  `,
})
export class ProfessionalsListPage {
  private readonly svc = inject(ProfessionalService);
  private readonly notify = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  readonly tab = signal<Tab>('voice-actors');
  readonly scopeFilter = signal<ServiceScope | ''>('');
  readonly professionals = signal<Professional[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly page = signal(1);
  readonly total = signal(0);
  readonly pageSize = 20;
  readonly settingsOpen = signal(false);
  readonly bulkSaving = signal(false);
  readonly visibilityUpdatingId = signal<string | null>(null);
  readonly hiddenProfessionalIds = signal<string[]>([]);
  readonly globalCount = computed(
    () => this.professionals().filter((item) => item.scope === 'GLOBAL').length,
  );
  readonly particularCount = computed(
    () => this.professionals().filter((item) => item.scope === 'PARTICULAR').length,
  );
  readonly visibleCount = computed(
    () => this.professionals().filter((item) => this.isVisible(item)).length,
  );
  readonly hiddenCount = computed(() => this.professionals().length - this.visibleCount());
  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize)));

  private pending?: Subscription;
  readonly publishing = computed(
    () => this.bulkSaving() || !!this.visibilityUpdatingId() || this.loading() || !!this.error(),
  );

  readonly searches = new Subject<string>();
  readonly term = signal('');
  readonly sort = signal('recent');
  readonly visibility = signal('');
  restart() {
    this.page.set(1);
    this.load();
  }

  constructor() {
    this.searches.pipe(debounceTime(300), takeUntilDestroyed()).subscribe((term) => {
      if (term === this.term()) this.restart();
    });
    this.load();
  }

  setTab(tab: Tab): void {
    if (this.tab() === tab) return;
    this.tab.set(tab);
    this.page.set(1);
    this.load();
  }

  onScope(value: string): void {
    this.scopeFilter.set((value as ServiceScope) || '');
    this.page.set(1);
    this.load();
  }

  clearFilter(): void {
    this.scopeFilter.set('');
    this.term.set('');
    this.sort.set('recent');
    this.visibility.set('');
    this.page.set(1);
    this.load();
  }

  changePage(delta: number): void {
    const next = Math.min(this.totalPages(), Math.max(1, this.page() + delta));
    if (next === this.page()) return;
    this.page.set(next);
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    const filters = {
      scope: this.scopeFilter() || undefined,
      page: this.page(),
      limit: this.pageSize,
      search: this.term().trim() || undefined,
      sort: this.sort(),
      visibility: this.visibility() || undefined,
    };
    const req =
      this.tab() === 'voice-actors'
        ? this.svc.listVoiceActors(filters)
        : this.svc.listProducers(filters);
    this.pending?.unsubscribe();
    this.pending = forkJoin({ list: req, visibility: this.svc.getCatalogVisibility() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ list: res, visibility }) => {
          this.hiddenProfessionalIds.set(visibility.hiddenProfessionalIds);
          this.professionals.set(res.professionals ?? []);
          this.total.set(res.pagination?.total ?? res.professionals?.length ?? 0);
          if (this.page() > this.totalPages()) {
            this.page.set(this.totalPages());
            this.load();
            return;
          }
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(err.message ?? 'Erro ao carregar profissionais');
          this.loading.set(false);
        },
      });
  }

  professionalKey(professional: Professional): string {
    return professional.userId || professional.id;
  }

  isVisible(professional: Professional): boolean {
    return !this.hiddenProfessionalIds().includes(this.professionalKey(professional));
  }

  toggleVisibility(professional: Professional, isVisible: boolean): void {
    const professionalId = this.professionalKey(professional);
    if (this.publishing()) return;
    this.visibilityUpdatingId.set(professionalId);
    this.svc.updateProfessionalVisibility(professionalId, isVisible).subscribe({
      next: (result) => {
        this.hiddenProfessionalIds.set(result.hiddenProfessionalIds);
        this.visibilityUpdatingId.set(null);
        if (this.visibility()) this.load();
      },
      error: (err) => {
        this.visibilityUpdatingId.set(null);
        this.notify.error(err.message ?? 'Não foi possível alterar a publicação.');
      },
    });
  }

  setAllVisible(isVisible: boolean): void {
    if (this.publishing()) return;
    if (this.term() || this.visibility()) return;
    this.bulkSaving.set(true);
    const role = this.tab() === 'voice-actors' ? 'VOICE_ACTOR' : 'PRODUCER';
    this.svc.updateBulkVisibility(role, isVisible, this.scopeFilter() || undefined).subscribe({
      next: (result) => {
        this.hiddenProfessionalIds.set(result.hiddenProfessionalIds);
        this.bulkSaving.set(false);
        this.notify.success(isVisible ? 'Profissionais publicados.' : 'Profissionais ocultados.');
      },
      error: (err) => {
        this.bulkSaving.set(false);
        this.notify.error(err.message ?? 'Não foi possível atualizar o catálogo.');
      },
    });
  }

  initials(name: string): string {
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase();
  }

  verificationLabel(status?: string): string {
    if (!status) return 'Não informada';
    const labels: Record<string, string> = {
      VERIFIED: 'Verificado',
      PENDING: 'Pendente',
      REJECTED: 'Não aprovado',
    };
    return labels[status] ?? status;
  }
}
