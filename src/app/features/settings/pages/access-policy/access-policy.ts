import { NegotiationPolicyPage } from '../negotiation-policy/negotiation-policy';
import { ProfessionalPanel } from '../../../users/pages/directory/professional-panel';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, Subject, catchError, switchMap, timer, fromEvent, merge } from 'rxjs';
import { ApiService } from '../../../../core/services/api';
import { AppStateService } from '../../../../core/services/app-state';
import { UserRole } from '../../../../core/models/user.model';

type Decision = 'inherit' | 'allow' | 'deny';

interface ActionRule {
  key: string;
  label: string;
  routes: string[];
  configurable: boolean;
  editable: boolean;
  roleRule: boolean | null;
  individualRule: boolean | null;
  delegatedRule: boolean | null;
  rule: boolean | null;
  allowed: boolean;
}

interface ManagedUser {
  id: string;
  name: string | null;
  email: string;
  role: UserRole;
}

@Component({
  selector: 'app-access-policy',
  imports: [NegotiationPolicyPage, ProfessionalPanel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="mx-auto max-w-5xl space-y-5 p-6">
      <header>
        <h2 class="text-xl font-bold">Permissões por ação</h2>
        <p class="mt-1 text-sm text-muted">
          As alterações valem na próxima solicitação. Uma permissão não amplia o acesso do papel nem
          permite acessar dados de outra conta.
        </p>
      </header>

      @if (!accountId()) {
        @if (platformAdmin()) {
          <app-negotiation-policy />
          <label class="block">
            <span class="text-sm font-semibold">Configurar por</span>
            <select
              class="mt-1 block w-full sm:mt-0 sm:ml-2 sm:inline-block sm:w-auto rounded border border-current/20 bg-transparent p-2"
              [value]="mode()"
              (change)="changeMode($any($event.target).value)"
              [disabled]="saving()"
            >
              <option value="role">Papel</option>
              <option value="user">Usuário</option>
            </select>
          </label>
        }

        @if (mode() === 'role') {
          <label class="block">
            <span class="text-sm font-semibold">Papel</span>
            <select
              class="mt-1 block w-full sm:mt-0 sm:ml-2 sm:inline-block sm:w-auto rounded border border-current/20 bg-transparent p-2"
              [value]="target()"
              (change)="select($any($event.target).value)"
              [disabled]="saving()"
            >
              @for (role of roles; track role.id) {
                <option [value]="role.id">{{ role.label }}</option>
              }
            </select>
          </label>
        } @else {
          <form
            class="flex flex-wrap items-end gap-2"
            (submit)="$event.preventDefault(); searchUsers(search.value)"
          >
            <label class="grid gap-1 text-sm font-semibold">
              Buscar conta
              <input
                #search
                class="rounded border border-current/20 bg-transparent p-2"
                placeholder="Nome ou e-mail"
                maxlength="100"
              />
            </label>
            <button class="rounded border border-current/20 px-3 py-2 text-sm" type="submit">
              Buscar
            </button>
          </form>
          @if (users().length === 0 && !searching()) {
            <p role="status">Nenhuma conta encontrada.</p>
          }
          @if (searching()) {
            <p role="status">Buscando contas…</p>
          }
          <label class="block">
            <span class="text-sm font-semibold">Usuário</span>
            <select
              class="mt-1 block w-full sm:mt-0 sm:ml-2 sm:inline-block sm:w-auto max-w-full rounded border border-current/20 bg-transparent p-2"
              [value]="target()"
              (change)="select($any($event.target).value)"
              [disabled]="saving()"
            >
              <option value="">Selecione uma conta</option>
              @for (user of users(); track user.id) {
                <option [value]="user.id">
                  {{ user.name ? user.name + ' · ' : '' }}{{ user.email }}
                </option>
              }
            </select>
          </label>
          @if (page() > 1 || moreUsers()) {
            <div class="flex items-center gap-3 text-sm">
              <button type="button" [disabled]="page() === 1" (click)="loadUsers(page() - 1)">
                Anterior
              </button>
              <span>Página {{ page() }}</span>
              <button type="button" [disabled]="!moreUsers()" (click)="loadUsers(page() + 1)">
                Próxima
              </button>
            </div>
          }
        }
      }

      @for (id of negotiationTargets(); track id) {
        <div class="rounded-xl border border-border p-4">
          <app-professional-panel [settingsOnly]="true" [platform]="true" [userId]="id" />
          <p class="mt-2 text-sm text-muted">
            A exceção substitui o padrão geral. Os bloqueios por ação continuam valendo.
          </p>
        </div>
      }
      @if (error()) {
        <p role="alert" class="text-sm text-danger">{{ error() }}</p>
      }
      @if (status()) {
        <p role="status" class="text-sm">{{ status() }}</p>
      }

      @if (target()) {
        <label class="block text-sm font-semibold">
          Filtrar ações
          <input
            class="mt-1 block w-full sm:mt-0 sm:ml-2 sm:inline-block sm:w-auto rounded border border-current/20 bg-transparent p-2"
            [value]="filter()"
            (input)="filter.set($any($event.target).value)"
          />
        </label>
        @if (platformAdmin()) {
          <label class="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              [checked]="showAll()"
              (change)="showAll.set($any($event.target).checked)"
            />
            Incluir ações protegidas e fora do papel
          </label>
        } @else {
          <p class="text-sm text-muted">
            Permitir remove o bloqueio da revenda, mas não substitui um bloqueio da plataforma.
          </p>
        }
        <div [attr.aria-busy]="loading() || saving()">
          @if (loading()) {
            <p role="status">Carregando permissões…</p>
          }
          @for (action of filtered(); track action.key) {
            <div
              class="grid gap-2 border-b border-current/10 py-3 sm:grid-cols-[1fr_auto] sm:items-center"
            >
              <div class="min-w-0">
                <p class="font-semibold">{{ action.label }}</p>
                @if (platformAdmin()) {
                  <p class="break-all text-xs text-muted">{{ action.routes.join(' · ') }}</p>
                }
                @if (action.editable) {
                  <p class="mt-1 text-xs text-muted">
                    {{ action.allowed ? 'Permitida pela política' : 'Bloqueada pela política' }}
                    · Papel: {{ decisionLabel(action.roleRule) }}
                    @if (mode() === 'user') {
                      · Plataforma: {{ decisionLabel(action.individualRule) }} · Revenda:
                      {{ decisionLabel(action.delegatedRule) }}
                    }
                  </p>
                } @else {
                  <p class="mt-1 text-xs text-muted">
                    {{ action.configurable ? 'Fora do papel' : 'Ação protegida' }}
                  </p>
                }
              </div>
              @if (action.editable) {
                <select
                  class="rounded border border-current/20 bg-transparent p-2 text-sm"
                  [attr.aria-label]="'Permissão para ' + action.label"
                  [value]="decision(action.rule)"
                  [disabled]="loading() || saving()"
                  (change)="save(action, $any($event.target))"
                >
                  <option value="inherit">
                    {{ platformAdmin() ? 'Herdar' : 'Seguir plataforma' }}
                  </option>
                  @if (platformAdmin() || action.rule === true) {
                    <option value="allow">Permitir</option>
                  }
                  <option value="deny">Bloquear</option>
                </select>
              }
            </div>
          } @empty {
            @if (!loading()) {
              <p class="text-sm text-muted">Nenhuma ação encontrada.</p>
            }
          }
        </div>
      }
    </section>
  `,
})
export class AccessPolicyPage {
  readonly accountRole = input<UserRole>();
  readonly negotiationTargets = computed(() => {
    if (!this.platformAdmin() || this.mode() !== 'user' || !this.target()) return [];
    const role = this.accountRole() ?? this.users().find((u) => u.id === this.target())?.role;
    return role === 'VOICE_ACTOR' || role === 'PRODUCER' ? [this.target()] : [];
  });
  readonly accountId = input<string>();
  private readonly api = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly state = inject(AppStateService);
  protected readonly platformAdmin = () => this.state.userRole() === 'SUPER_ADMIN';
  protected readonly mode = signal<'role' | 'user'>(this.platformAdmin() ? 'role' : 'user');
  protected readonly roles: { id: UserRole; label: string }[] = [
    { id: 'CLIENT', label: 'Cliente' },
    { id: 'VOICE_ACTOR', label: 'Locutor' },
    { id: 'PRODUCER', label: 'Produtor' },
    { id: 'RESELLER', label: 'Revendedor' },
    { id: 'RESELLER_MANAGER', label: 'Gerente de revenda' },
    { id: 'ADMIN', label: 'Administrador' },
    { id: 'SUPER_ADMIN', label: 'Superadmin' },
  ];

  protected readonly target = signal(this.platformAdmin() ? 'CLIENT' : '');
  protected readonly users = signal<ManagedUser[]>([]);
  protected readonly rules = signal<ActionRule[]>([]);
  protected readonly showAll = signal(false);
  protected readonly filter = signal('');
  protected readonly page = signal(1);
  protected readonly moreUsers = signal(false);
  protected readonly loading = signal(false);
  protected readonly searching = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly status = signal('');

  private search = '';
  private readonly ruleRequests = new Subject<string>();
  private readonly userRequests = new Subject<number>();

  constructor() {
    this.ruleRequests
      .pipe(
        switchMap((endpoint) =>
          endpoint
            ? this.api.get<ActionRule[]>(endpoint).pipe(
                catchError((error: Error) => {
                  this.rules.set([]);
                  this.loading.set(false);
                  this.error.set(error.message);
                  return EMPTY;
                }),
              )
            : EMPTY,
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((rules) => {
        this.error.set('');
        this.rules.set(rules);
        this.loading.set(false);
      });

    this.userRequests
      .pipe(
        switchMap((page) =>
          this.api
            .get<{
              users: ManagedUser[];
              more: boolean;
            }>('/access-policy/users', { q: this.search, page })
            .pipe(
              catchError((error: Error) => {
                this.searching.set(false);
                this.error.set(error.message);
                return EMPTY;
              }),
            ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ users, more }) => {
        this.searching.set(false);
        this.users.set(users);
        this.moreUsers.set(more);
      });

    if (typeof window !== 'undefined')
      merge(timer(30000, 30000), fromEvent(window, 'focus'))
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => {
          if (this.target() && !this.loading() && !this.saving()) {
            this.ruleRequests.next(this.endpoint());
          }
        });
  }

  ngOnInit() {
    const id = this.accountId();
    if (id) {
      this.mode.set('user');
      this.select(id);
    } else if (this.platformAdmin()) this.select('CLIENT');
    else this.loadUsers(1);
  }

  protected changeMode(mode: 'role' | 'user') {
    this.mode.set(mode);
    this.select(mode === 'role' ? 'CLIENT' : '');
    if (mode === 'user') this.loadUsers(1);
  }

  protected searchUsers(search: string) {
    this.search = search.trim();
    this.loadUsers(1);
  }

  protected loadUsers(page: number) {
    if (this.saving()) return;
    this.select('');
    this.page.set(page);
    this.users.set([]);
    this.moreUsers.set(false);
    this.searching.set(true);
    this.userRequests.next(page);
  }

  protected select(target: string) {
    this.target.set(target);
    this.rules.set([]);
    this.error.set('');
    this.status.set('');
    this.loading.set(Boolean(target));
    this.ruleRequests.next(target ? this.endpoint() : '');
  }

  protected readonly filtered = computed(() => {
    const filter = this.filter().trim().toLowerCase();
    return this.rules().filter(
      (action) =>
        (action.editable || (this.platformAdmin() && this.showAll())) &&
        [action.label, action.key, ...action.routes].some((text) =>
          text.toLowerCase().includes(filter),
        ),
    );
  });

  protected decision(value: boolean | null): Decision {
    return value === null ? 'inherit' : value ? 'allow' : 'deny';
  }

  protected decisionLabel(value: boolean | null) {
    return { inherit: 'Herdar', allow: 'Permitir', deny: 'Bloquear' }[this.decision(value)];
  }

  protected save(action: ActionRule, select: HTMLSelectElement) {
    const decision = select.value as Decision;
    this.ruleRequests.next('');
    this.error.set('');
    this.status.set('');
    this.saving.set(true);
    this.api
      .put(`${this.endpoint()}/${encodeURIComponent(action.key)}`, { decision })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.loading.set(true);
          this.ruleRequests.next(this.endpoint());
          this.status.set('Permissão salva.');
          this.saving.set(false);
        },
        error: (error: Error) => {
          select.value = this.decision(action.rule);
          this.error.set(error.message);
          this.saving.set(false);
        },
      });
  }

  private endpoint() {
    return `/access-policy/${this.mode() === 'role' ? 'roles' : 'users'}/${encodeURIComponent(this.target())}`;
  }
}
