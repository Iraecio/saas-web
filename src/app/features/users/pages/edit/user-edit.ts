import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { UiCardComponent } from '../../../../shared/ui/card/ui-card';
import { UserService } from '../../services/user';
import { ResellerService } from '../../../resellers/services/reseller';
import { AuthService } from '../../../../core/services/auth';
import { AppStateService } from '../../../../core/services/app-state';
import { User, UserPermission, UserRole } from '../../../../core/models/user.model';
import { Reseller } from '../../../resellers/models/reseller.model';
import { UiLoaderComponent } from '../../../../shared/ui/loader/ui-loader';
import { LucideArrowLeft, LucideArrowRight, LucideCheck, LucideCircleCheck } from '@lucide/angular';
import { ROLE_LABELS } from '../../../../core/models/user-role-presentation';

const ROLE_COLORS: Record<UserRole, string> = {
  SUPER_ADMIN: 'text-danger',
  ADMIN: 'text-warning',
  RESELLER: 'text-brand',
  RESELLER_MANAGER: 'text-brand',
  VOICE_ACTOR: 'text-brand',
  PRODUCER: 'text-brand',
  CLIENT: 'text-success',
};

const PERMISSION_CATALOG: Record<UserRole, string[]> = {
  SUPER_ADMIN: [
    'can_manage_users',
    'can_view_audit_log',
    'can_manage_resellers',
    'can_create_role_defaults',
    'can_manage_permissions',
  ],
  ADMIN: ['can_manage_users', 'can_view_audit_log', 'can_manage_resellers'],
  RESELLER: [],
  RESELLER_MANAGER: [
    'manage_clients',
    'can_place_orders_on_behalf',
    'can_access_billing',
    'can_view_reports',
    'can_edit_client_profile',
    'can_manage_team_members',
  ],
  VOICE_ACTOR: [
    'can_view_assigned_orders',
    'can_deliver_recordings',
    'can_message_clients',
    'can_upload_audio_files',
  ],
  PRODUCER: ['can_upload_production_files', 'can_view_assigned_orders'],
  CLIENT: [],
};

@Component({
  selector: 'app-user-edit',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    UiCardComponent,
    UiLoaderComponent,
    DatePipe,
    LucideArrowLeft,
    LucideArrowRight,
    LucideCheck,
    LucideCircleCheck,
  ],
  template: `
    <div class="p-6" [class.max-w-2xl]="activeTab() === 'dados'">
      <!-- Cabeçalho -->
      <header class="mb-6">
        <a
          [routerLink]="isSuperAdmin() ? ['/admin/users', id()] : ['/admin/users']"
          queryParamsHandling="preserve"
          class="back-link"
          ><svg lucideArrowLeft class="size-4" aria-hidden="true"></svg
          >{{ isSuperAdmin() ? 'Voltar ao cadastro' : 'Voltar para usuários' }}</a
        >
        <div class="mt-3 flex items-center gap-3">
          <div
            class="flex h-10 w-10 items-center justify-center rounded-full bg-brand-subtle text-sm font-bold text-brand"
          >
            {{ initials() }}
          </div>
          <div>
            <h1 class="text-2xl font-bold text-foreground">
              {{ user()?.name || user()?.email || 'Usuário' }}
            </h1>
            <span class="text-xs font-semibold uppercase tracking-wide" [class]="roleColor()">
              {{ roleLabel() }}
            </span>
          </div>
        </div>
      </header>

      @if (loadError()) {
        <div class="rounded-lg border border-danger/30 bg-danger-subtle p-4 text-sm text-danger">
          {{ loadError() }}
        </div>
      }

      @if (loading()) {
        <div class="flex items-center gap-2 text-sm text-muted">
          <div
            class="h-4 w-4 animate-spin rounded-full border-2 border-border border-t-foreground"
          ></div>
          Carregando...
        </div>
      }

      @if (user()) {
        <!-- Abas (permissões ocultas até API suportar GET de permissões por usuário) -->
        <nav class="mb-6 flex gap-1 border-b border-border">
          <button
            type="button"
            (click)="activeTab.set('dados')"
            class="px-4 pb-3 text-sm transition-colors"
            [class]="
              activeTab() === 'dados'
                ? 'border-b-2 border-brand text-foreground font-semibold'
                : 'text-muted hover:text-foreground'
            "
          >
            Dados do usuário
          </button>
        </nav>

        <!-- ── ABA: DADOS ──────────────────────────────────── -->
        @if (activeTab() === 'dados') {
          <form [formGroup]="form" (ngSubmit)="save()" class="space-y-6">
            <ui-card title="Informações básicas">
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label class="mb-1 block text-sm font-medium text-foreground"
                    >Nome completo</label
                  >
                  <input
                    type="text"
                    formControlName="name"
                    class="form-input w-full"
                    placeholder="Nome do usuário"
                  />
                  @if (f['name'].invalid && f['name'].touched) {
                    <p class="mt-1 text-xs text-danger">Mínimo 2 caracteres</p>
                  }
                </div>
                <div>
                  <label
                    for="user-edit-email"
                    class="mb-1 block text-sm font-medium text-foreground"
                    >Email</label
                  >
                  <input
                    id="user-edit-email"
                    readonly
                    title="Alteração pelo fluxo de confirmação de e-mail"
                    type="email"
                    formControlName="email"
                    class="form-input w-full"
                    placeholder="email@exemplo.com"
                  />
                  @if (f['email'].invalid && f['email'].touched) {
                    <p class="mt-1 text-xs text-danger">Email inválido</p>
                  }
                </div>
              </div>
            </ui-card>

            <ui-card title="Acesso e papel">
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label for="user-edit-role" class="mb-1 block text-sm font-medium text-foreground"
                    >Papel</label
                  >
                  <select id="user-edit-role" formControlName="role" class="form-input w-full">
                    @for (entry of roleOptions; track entry.value) {
                      <option [value]="entry.value">{{ entry.label }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label
                    for="user-edit-isactive"
                    class="mb-1 block text-sm font-medium text-foreground"
                    >Status</label
                  >
                  <select
                    id="user-edit-isactive"
                    formControlName="isActive"
                    class="form-input w-full"
                  >
                    <option value="true">Ativo</option>
                    <option value="false">Inativo</option>
                  </select>
                </div>
              </div>
            </ui-card>

            @if (showResellerField()) {
              <ui-card title="Vínculo com revendedor">
                <div>
                  <label
                    for="user-edit-resellerid"
                    class="mb-1 block text-sm font-medium text-foreground"
                  >
                    Revendedor responsável
                  </label>
                  <select
                    id="user-edit-resellerid"
                    formControlName="resellerId"
                    class="form-input w-full"
                  >
                    <option value="">Nenhum (cliente direto)</option>
                    @for (r of resellers(); track r.id) {
                      <option [value]="r.id">{{ r.name }} — {{ r.email }}</option>
                    }
                  </select>
                </div>
              </ui-card>
            }

            <!-- Redefinição de senha (só SUPER_ADMIN) -->
            @if (isSuperAdmin()) {
              <ui-card title="Senha do usuário">
                <div class="flex items-center justify-between">
                  <div>
                    <p class="text-sm text-muted">
                      Envia um link de redefinição de senha para o email do usuário.
                    </p>
                  </div>
                  <button
                    type="button"
                    class="btn-secondary shrink-0"
                    [disabled]="resetLinkSending()"
                    (click)="sendResetLink()"
                  >
                    @if (resetLinkSending()) {
                      Enviando...
                    } @else if (resetLinkSent()) {
                      <svg lucideCheck class="size-4" aria-hidden="true"></svg>
                      Link enviado
                    } @else {
                      Enviar link de redefinição
                    }
                  </button>
                </div>
                @if (resetLinkError()) {
                  <p class="mt-2 text-sm text-danger">{{ resetLinkError() }}</p>
                }
              </ui-card>
            }

            <ui-card title="Informações da conta">
              <dl class="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                <div>
                  <dt class="text-muted">ID</dt>
                  <dd class="break-all font-mono text-xs text-foreground">
                    {{ user()?.id }}
                  </dd>
                </div>
                <div>
                  <dt class="text-muted">Último login</dt>
                  <dd class="text-foreground">
                    {{
                      user()?.lastLoginAt
                        ? (user()!.lastLoginAt! | date: 'dd/MM/yyyy HH:mm')
                        : 'Nunca'
                    }}
                  </dd>
                </div>
                <div>
                  <dt class="text-muted">Criado em</dt>
                  <dd class="text-foreground">
                    {{ user()?.createdAt ? (user()!.createdAt! | date: 'dd/MM/yyyy') : '—' }}
                  </dd>
                </div>
                <div>
                  <dt class="text-muted">Atualizado em</dt>
                  <dd class="text-foreground">
                    {{ user()?.updatedAt ? (user()!.updatedAt! | date: 'dd/MM/yyyy') : '—' }}
                  </dd>
                </div>
              </dl>
            </ui-card>

            @if (saveError()) {
              <div
                class="rounded-lg border border-danger/30 bg-danger-subtle px-4 py-3 text-sm text-danger"
              >
                {{ saveError() }}
              </div>
            }
            @if (saveSuccess()) {
              <p class="alert alert-success" role="status">
                <svg
                  lucideCircleCheck
                  class="mt-0.5 size-4 shrink-0 text-success"
                  aria-hidden="true"
                ></svg>
                <span>Usuário atualizado com sucesso</span>
              </p>
            }

            <div class="flex items-center justify-between border-t border-border pt-4">
              <a
                [routerLink]="isSuperAdmin() ? ['/admin/users', id()] : ['/admin/users']"
                queryParamsHandling="preserve"
                class="btn-secondary"
                >Cancelar</a
              >
              <button type="submit" class="btn-primary" [disabled]="form.invalid || saving()">
                {{ saving() ? 'Salvando...' : 'Salvar alterações' }}
              </button>
            </div>
          </form>
        }

        <!-- ── ABA: PERMISSÕES ─────────────────────────────── -->
        @if (activeTab() === 'permissoes') {
          <div class="space-y-4">
            <!-- Transfer list -->
            <div class="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_auto_1fr]">
              <!-- Coluna esquerda: disponíveis -->
              <div class="flex flex-col rounded-xl border border-border overflow-hidden">
                <div
                  class="flex items-center justify-between border-b border-border bg-surface-subtle px-4 py-3"
                >
                  <span class="text-sm font-semibold text-foreground">Disponíveis</span>
                  <span class="text-xs text-muted">{{ availablePerms().length }} permissões</span>
                </div>
                <div
                  class="flex-1 overflow-y-auto divide-y divide-border min-h-[200px] max-h-[360px]"
                >
                  @if (availablePerms().length === 0) {
                    <p class="p-6 text-center text-sm text-muted">
                      Todas as permissões já foram concedidas
                    </p>
                  }
                  @for (perm of availablePerms(); track perm) {
                    <label
                      class="flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-surface-subtle transition-colors"
                    >
                      <input
                        type="checkbox"
                        class="h-4 w-4 rounded border-border accent-brand"
                        [checked]="selectedAvailable().has(perm)"
                        (change)="toggleAvailable(perm)"
                      />
                      <span class="font-mono text-xs text-foreground">{{ perm }}</span>
                    </label>
                  }
                </div>
                <div class="border-t border-border p-3">
                  <button
                    type="button"
                    (click)="grantSelected()"
                    [disabled]="selectedAvailable().size === 0 || permBusy()"
                    class="btn-secondary w-full"
                    [attr.aria-busy]="permBusy() || null"
                  >
                    @if (permBusy()) {
                      <ui-loader size="sm" />
                      Processando…
                    } @else {
                      Conceder selecionadas
                      <svg lucideArrowRight class="size-4" aria-hidden="true"></svg>
                    }
                  </button>
                </div>
              </div>

              <!-- Setas centrais -->
              <div
                class="hidden lg:flex flex-col items-center justify-center gap-3 py-8 text-muted"
              >
                <svg
                  class="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke-width="2"
                  stroke="currentColor"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"
                  />
                </svg>
                <svg
                  class="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke-width="2"
                  stroke="currentColor"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"
                  />
                </svg>
              </div>

              <!-- Coluna direita: concedidas -->
              <div class="flex flex-col rounded-xl border border-border overflow-hidden">
                <div
                  class="flex items-center justify-between border-b border-border bg-surface-subtle px-4 py-3"
                >
                  <span class="text-sm font-semibold text-foreground">Concedidas</span>
                  <span class="text-xs text-muted">{{ grantedPerms().length }} permissões</span>
                </div>
                <div
                  class="flex-1 overflow-y-auto divide-y divide-border min-h-[200px] max-h-[360px]"
                >
                  @if (grantedPerms().length === 0) {
                    <p class="p-6 text-center text-sm text-muted">Nenhuma permissão concedida</p>
                  }
                  @for (perm of grantedPerms(); track perm.permissionName) {
                    <label
                      class="flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-surface-subtle transition-colors"
                    >
                      <input
                        type="checkbox"
                        class="h-4 w-4 rounded border-border accent-brand"
                        [checked]="selectedGranted().has(perm.permissionName)"
                        (change)="toggleGranted(perm.permissionName)"
                      />
                      <div class="min-w-0 flex-1">
                        <span class="font-mono text-xs text-foreground">{{
                          perm.permissionName
                        }}</span>
                        <p class="text-[10px] text-muted mt-0.5">
                          Concedida {{ perm.grantedAt | date: 'dd/MM/yyyy' }}
                          @if (perm.expiresAt) {
                            · Expira {{ perm.expiresAt | date: 'dd/MM/yyyy' }}
                          }
                        </p>
                      </div>
                    </label>
                  }
                </div>
                <div class="border-t border-border p-3">
                  <button
                    type="button"
                    (click)="revokeSelected()"
                    [disabled]="selectedGranted().size === 0 || permBusy()"
                    class="btn-secondary w-full text-danger"
                    [attr.aria-busy]="permBusy() || null"
                  >
                    @if (permBusy()) {
                      <ui-loader size="sm" />
                      Processando…
                    } @else {
                      <svg lucideArrowLeft class="size-4" aria-hidden="true"></svg>
                      Revogar selecionadas
                    }
                  </button>
                </div>
              </div>
            </div>

            <!-- Conceder permissão customizada -->
            <div class="rounded-xl border border-dashed border-border-strong p-4">
              <p class="mb-3 text-xs font-semibold uppercase tracking-widest text-muted">
                Permissão customizada
              </p>
              <div class="flex gap-2">
                <input
                  aria-label="Permissão customizada"
                  type="text"
                  [value]="customPermInput()"
                  (input)="customPermInput.set($any($event.target).value)"
                  placeholder="ex: can_access_beta_feature"
                  class="form-input flex-1 font-mono text-sm"
                />
                <button
                  type="button"
                  (click)="grantCustom()"
                  [disabled]="!customPermInput().trim() || permBusy()"
                  class="btn-primary shrink-0 text-sm disabled:opacity-40"
                >
                  + Conceder
                </button>
              </div>
            </div>

            @if (permError()) {
              <div
                class="rounded-lg border border-danger/30 bg-danger-subtle px-4 py-3 text-sm text-danger"
              >
                {{ permError() }}
              </div>
            }
            @if (permSuccess()) {
              <p class="alert alert-success" role="status">
                <svg
                  lucideCircleCheck
                  class="mt-0.5 size-4 shrink-0 text-success"
                  aria-hidden="true"
                ></svg>
                <span>{{ permSuccess() }}</span>
              </p>
            }
          </div>
        }
      }
    </div>
  `,
})
export class UserEditComponent implements OnInit {
  readonly id = input.required<string>();

  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);
  private readonly resellerService = inject(ResellerService);
  private readonly authService = inject(AuthService);
  private readonly appState = inject(AppStateService);
  private readonly destroyRef = inject(DestroyRef);

  // ── State ──────────────────────────────────────────────────────────────────

  readonly activeTab = signal<'dados' | 'permissoes'>('dados');
  readonly user = signal<User | null>(null);
  readonly resellers = signal<Reseller[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);

  // Dados tab
  readonly saving = signal(false);
  readonly saveError = signal<string | null>(null);
  readonly saveSuccess = signal(false);

  // Reset link (admin)
  readonly resetLinkSending = signal(false);
  readonly resetLinkSent = signal(false);
  readonly resetLinkError = signal<string | null>(null);

  readonly isSuperAdmin = computed(() => this.appState.userRole() === 'SUPER_ADMIN');

  // Permissões tab
  readonly grantedPerms = signal<UserPermission[]>([]);
  readonly selectedAvailable = signal<Set<string>>(new Set());
  readonly selectedGranted = signal<Set<string>>(new Set());
  readonly permBusy = signal(false);
  readonly permError = signal<string | null>(null);
  readonly permSuccess = signal<string | null>(null);
  readonly customPermInput = signal('');

  readonly availablePerms = computed(() => {
    const role = this.user()?.role ?? 'CLIENT';
    const catalog = PERMISSION_CATALOG[role];
    const granted = new Set(this.grantedPerms().map((p) => p.permissionName));
    return catalog.filter((p) => !granted.has(p));
  });

  // ── Form ───────────────────────────────────────────────────────────────────

  readonly roleOptions = (Object.entries(ROLE_LABELS) as [UserRole, string][]).map(
    ([value, label]) => ({ value, label }),
  );

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    role: ['CLIENT' as UserRole, Validators.required],
    isActive: ['true'],
    resellerId: [''],
  });

  get f() {
    return this.form.controls;
  }

  // ── Computed display ───────────────────────────────────────────────────────

  readonly initials = () => {
    const u = this.user();
    const s = u?.name || u?.email || '';
    return s.slice(0, 2).toUpperCase();
  };
  readonly roleLabel = () => ROLE_LABELS[this.user()?.role ?? 'CLIENT'];
  readonly roleColor = () => ROLE_COLORS[this.user()?.role ?? 'CLIENT'];
  readonly showResellerField = () => {
    const r = this.f['role'].value;
    return r === 'CLIENT' || r === 'RESELLER_MANAGER';
  };

  // ── Lifecycle ──────────────────────────────────────────────────────────────

  ngOnInit(): void {
    forkJoin({
      user: this.userService.getFull(this.id()).pipe(catchError(() => of(null))),
      resellers: this.resellerService.list().pipe(catchError(() => of([]))),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(({ user, resellers }) => {
        this.resellers.set(resellers as Reseller[]);
        if (user) {
          this.user.set(user);
          if (this.appState.user()?.id === user.id) {
            this.form.controls.role.disable();
            this.form.controls.isActive.disable();
          }
          this.grantedPerms.set(user.permissions ?? []);
          this.form.patchValue({
            name: user.name ?? '',
            email: user.email,
            role: user.role,
            isActive: String(user.isActive ?? true),
            resellerId: user.resellerId ?? '',
          });
        } else {
          this.loadError.set('Não foi possível carregar o usuário.');
        }
        this.loading.set(false);
      });
  }

  // ── Dados ──────────────────────────────────────────────────────────────────

  save(): void {
    if (this.form.invalid || this.saving()) return;
    this.saving.set(true);
    this.saveError.set(null);
    this.saveSuccess.set(false);

    const { name, role, isActive, resellerId } = this.form.getRawValue();
    const dto: Record<string, unknown> = { name, role, isActive: isActive === 'true' };
    if (role === 'CLIENT' || role === 'RESELLER_MANAGER') dto['resellerId'] = resellerId || null;

    this.userService
      .updateRaw(this.id(), dto)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.user.set(updated);
          this.saving.set(false);
          this.saveSuccess.set(true);
          setTimeout(() => this.saveSuccess.set(false), 3000);
        },
        error: (err: Error) => {
          this.saving.set(false);
          this.saveError.set(err.message ?? 'Erro ao salvar');
        },
      });
  }

  // ── Reset de senha (admin) ────────────────────────────────────────────────

  sendResetLink(): void {
    const email = this.user()?.email;
    if (!email) return;
    this.resetLinkSending.set(true);
    this.resetLinkError.set(null);

    this.authService
      .forgotPassword(email)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.resetLinkSending.set(false);
          this.resetLinkSent.set(true);
          setTimeout(() => this.resetLinkSent.set(false), 5000);
        },
        error: (err: Error) => {
          this.resetLinkSending.set(false);
          this.resetLinkError.set(err.message ?? 'Erro ao enviar link.');
        },
      });
  }

  // ── Permissões: seleção ────────────────────────────────────────────────────

  toggleAvailable(perm: string): void {
    this.selectedAvailable.update((s) => {
      const n = new Set(s);
      n.has(perm) ? n.delete(perm) : n.add(perm);
      return n;
    });
  }

  toggleGranted(perm: string): void {
    this.selectedGranted.update((s) => {
      const n = new Set(s);
      n.has(perm) ? n.delete(perm) : n.add(perm);
      return n;
    });
  }

  // ── Permissões: concessão ──────────────────────────────────────────────────

  grantSelected(): void {
    const perms = [...this.selectedAvailable()];
    if (!perms.length) return;
    this.executeGrants(perms, () => this.selectedAvailable.set(new Set()));
  }

  grantCustom(): void {
    const perm = this.customPermInput().trim();
    if (!perm) return;
    this.executeGrants([perm], () => this.customPermInput.set(''));
  }

  private executeGrants(perms: string[], onDone: () => void): void {
    this.permBusy.set(true);
    this.permError.set(null);
    this.permSuccess.set(null);

    const calls = perms.map((p) =>
      this.userService
        .grantPermission(this.id(), { permissionName: p })
        .pipe(catchError(() => of(null))),
    );

    forkJoin(calls)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (results) => {
          const granted = results.filter((r): r is UserPermission => r !== null);
          this.grantedPerms.update((cur) => [...cur, ...granted]);
          this.permBusy.set(false);
          this.permSuccess.set(`${granted.length} permissão(ões) concedida(s)`);
          onDone();
          setTimeout(() => this.permSuccess.set(null), 3000);
        },
        error: (err: Error) => {
          this.permBusy.set(false);
          this.permError.set(err.message ?? 'Erro ao conceder permissão');
        },
      });
  }

  // ── Permissões: revogação ──────────────────────────────────────────────────

  revokeSelected(): void {
    const perms = [...this.selectedGranted()];
    if (!perms.length) return;
    this.permBusy.set(true);
    this.permError.set(null);
    this.permSuccess.set(null);

    const calls = perms.map((p) =>
      this.userService.revokePermission(this.id(), p).pipe(catchError(() => of(null))),
    );

    forkJoin(calls)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          const revoked = new Set(perms);
          this.grantedPerms.update((cur) => cur.filter((p) => !revoked.has(p.permissionName)));
          this.selectedGranted.set(new Set());
          this.permBusy.set(false);
          this.permSuccess.set(`${perms.length} permissão(ões) revogada(s)`);
          setTimeout(() => this.permSuccess.set(null), 3000);
        },
        error: (err: Error) => {
          this.permBusy.set(false);
          this.permError.set(err.message ?? 'Erro ao revogar permissão');
        },
      });
  }
}
