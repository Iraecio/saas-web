import { BrandMarkComponent } from '../../../../shared/components/brand-mark/brand-mark';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService, DevLoginUser } from '../../../../core/services/auth';
import { AppStateService } from '../../../../core/services/app-state';
import { UserRole } from '../../../../core/models/user.model';
import { RuntimeConfigService } from '../../../../core/services/runtime-config';
import { roleLabel } from '../../../../core/models/user-role-presentation';
import {
  LucideArrowRight,
  LucideCircleAlert,
  LucideDynamicIcon,
  LucideEye,
  LucideEyeOff,
} from '@lucide/angular';

@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, BrandMarkComponent, LucideDynamicIcon],
  template: `
    <div class="auth-page">
      <div class="auth-card max-w-[540px]">
        <div class="auth-brand">
          <app-brand-mark [prominent]="true" />
        </div>
        <section class="p-6 sm:p-10 lg:p-12">
          <div class="mx-auto w-full max-w-[420px]">
            <div class="mb-8">
              <h1 class="text-[28px] tracking-tight">Entrar</h1>
              <p class="mt-2 text-sm text-muted">Informe suas credenciais para acessar o painel.</p>
            </div>

            <form
              [formGroup]="form"
              (ngSubmit)="submit()"
              class="auth-stagger space-y-5"
              novalidate
            >
              <div>
                <label for="login-email" class="form-label">E-mail</label>
                <input
                  id="login-email"
                  type="email"
                  formControlName="email"
                  autocomplete="email"
                  inputmode="email"
                  placeholder="seu@email.com"
                  class="form-input h-12 px-4"
                  [attr.aria-describedby]="showError('email') ? 'login-email-error' : null"
                  required
                />
                @if (showError('email')) {
                  <p id="login-email-error" class="form-error">
                    {{
                      form.controls.email.errors?.['required']
                        ? 'Informe seu e-mail.'
                        : 'Confira o formato do e-mail.'
                    }}
                  </p>
                }
              </div>

              <div>
                <div class="flex items-baseline justify-between gap-3">
                  <label for="login-password" class="form-label">Senha</label>
                  <a routerLink="/auth/forgot-password" class="text-link text-sm">Esqueceu?</a>
                </div>
                <div class="relative">
                  <input
                    id="login-password"
                    [type]="showPassword() ? 'text' : 'password'"
                    formControlName="password"
                    autocomplete="current-password"
                    class="form-input h-12 px-4 pr-12"
                    [attr.aria-describedby]="showError('password') ? 'login-password-error' : null"
                    required
                  />
                  <button
                    type="button"
                    (click)="togglePassword()"
                    [attr.aria-label]="showPassword() ? 'Ocultar senha' : 'Mostrar senha'"
                    [attr.aria-pressed]="showPassword()"
                    class="btn-icon absolute right-1 top-1/2 size-10 -translate-y-1/2"
                  >
                    <svg
                      [lucideIcon]="showPassword() ? icons.eyeOff : icons.eye"
                      class="size-5"
                      aria-hidden="true"
                    ></svg>
                  </button>
                </div>
                @if (showError('password')) {
                  <p id="login-password-error" class="form-error">
                    A senha tem pelo menos 8 caracteres.
                  </p>
                }
              </div>

              @if (mfaRequired()) {
                <div>
                  <label class="form-label" for="login-mfa-code">Código do autenticador</label>
                  <input
                    id="login-mfa-code"
                    class="form-input h-12 px-4 tracking-[0.3em] tabular-nums"
                    inputmode="numeric"
                    autocomplete="one-time-code"
                    maxlength="6"
                    [value]="mfaCode()"
                    (input)="mfaCode.set($any($event.target).value)"
                  />
                  <p class="form-hint">Seis dígitos do aplicativo autenticador.</p>
                </div>
              }

              @if (error()) {
                <div class="alert alert-danger" role="alert">
                  <svg
                    [lucideIcon]="icons.alert"
                    class="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  ></svg>
                  <div>
                    <p>{{ error() }}</p>
                    @if (confirmationRequired()) {
                      <a
                        routerLink="/auth/confirm-email"
                        class="mt-1 inline-block font-semibold underline underline-offset-4"
                      >
                        Reenviar confirmação
                      </a>
                    }
                  </div>
                </div>
              }

              <button
                type="submit"
                [disabled]="loading()"
                [attr.aria-busy]="loading() || null"
                class="btn-primary h-12 w-full text-[15px]"
              >
                @if (loading()) {
                  <span
                    class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                    aria-hidden="true"
                  ></span>
                  Entrando…
                } @else {
                  Entrar
                  <svg [lucideIcon]="icons.arrow" class="size-4" aria-hidden="true"></svg>
                }
              </button>
            </form>

            @if (devQuickAccessEnabled()) {
              <!-- Divisor -->
              <div class="relative my-8">
                <div class="absolute inset-0 flex items-center">
                  <div class="w-full border-t border-border"></div>
                </div>
                <div class="relative flex justify-center text-sm">
                  <span class="bg-surface px-2 text-muted">Ou</span>
                </div>
              </div>

              <!-- Acesso Rápido (DEV) -->
              <div
                class="rounded-lg border border-dashed border-border-strong bg-surface-subtle/70 p-4"
              >
                <p class="eyebrow mb-3 text-center">Acesso rápido · dev</p>
                @if (devUsersLoading()) {
                  <p class="py-3 text-center text-xs text-muted">Carregando usuários...</p>
                } @else if (devUsersError()) {
                  <p class="py-3 text-center text-xs text-muted">{{ devUsersError() }}</p>
                } @else {
                  <div class="space-y-4">
                    @for (group of devUserGroups(); track group.role) {
                      <section>
                        <p class="mb-2 text-xs font-semibold text-muted">
                          {{ roleLabel(group.role) }} · {{ group.users.length }}
                        </p>
                        <div class="grid grid-cols-2 gap-2">
                          @for (u of group.users; track u.email) {
                            <button
                              type="button"
                              (click)="quickLogin(u.email)"
                              [disabled]="loading()"
                              class="flex min-w-0 flex-col items-start rounded-md border border-border bg-surface px-3 py-2 text-left transition-colors hover:border-brand/40 hover:bg-brand-subtle disabled:opacity-45"
                            >
                              <span class="text-[11px] font-semibold text-brand">{{
                                roleLabel(u.role)
                              }}</span>
                              <span class="mt-0.5 w-full truncate text-xs text-foreground">{{
                                u.name || u.email
                              }}</span>
                              <span class="w-full truncate text-[10px] text-muted">{{
                                u.email
                              }}</span>
                            </button>
                          }
                        </div>
                      </section>
                    } @empty {
                      <p class="py-3 text-center text-xs text-muted">Nenhum usuário disponível.</p>
                    }
                  </div>
                }
              </div>
            }

            <p class="mt-6 text-center text-sm text-muted">
              Não tem uma conta?
              <a routerLink="/auth/register" class="text-link font-semibold">Criar agora</a>
            </p>
          </div>
        </section>
      </div>
    </div>
  `,
})
export class LoginComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly mfaRequired = signal(false);
  readonly mfaCode = signal('');
  readonly confirmationRequired = signal(false);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly appState = inject(AppStateService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly runtimeConfig = inject(RuntimeConfigService);

  readonly loading = signal(false);
  readonly error = signal<string | undefined>(undefined);
  readonly showPassword = signal(false);
  readonly devQuickAccessEnabled = signal(false);
  readonly devUsers = signal<DevLoginUser[]>([]);
  readonly devUsersLoading = signal(false);
  readonly devUsersError = signal<string | undefined>(undefined);
  readonly devUserGroups = computed(() => {
    const roleOrder: UserRole[] = [
      'SUPER_ADMIN',
      'ADMIN',
      'RESELLER',
      'RESELLER_MANAGER',
      'VOICE_ACTOR',
      'PRODUCER',
      'CLIENT',
    ];
    return roleOrder
      .map((role) => ({ role, users: this.devUsers().filter((user) => user.role === role) }))
      .filter((group) => group.users.length > 0);
  });

  private readonly roleDashboardMap: Record<UserRole, string> = {
    SUPER_ADMIN: 'admin',
    ADMIN: 'admin',
    RESELLER: 'reseller',
    RESELLER_MANAGER: 'reseller',
    VOICE_ACTOR: 'voice-actor',
    PRODUCER: 'producer',
    CLIENT: 'client',
  };

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.runtimeConfig
      .load()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((config) => {
        this.devQuickAccessEnabled.set(config.features.devQuickAccess);
        if (config.features.devQuickAccess) this.loadDevUsers();
      });
    // Supabase redireciona para a URL base com o token no hash fragment
    // ex: /auth/login#access_token=...&type=recovery
    const hash = window.location.hash.slice(1);
    if (!hash) return;
    const params = new URLSearchParams(hash);
    if (params.get('type') === 'recovery') {
      const token = params.get('access_token') ?? '';
      this.router.navigate(['/auth/reset-password'], {
        queryParams: { token },
        replaceUrl: true,
      });
    }
  }

  readonly roleLabel = roleLabel;

  protected readonly icons = {
    eye: LucideEye,
    eyeOff: LucideEyeOff,
    alert: LucideCircleAlert,
    arrow: LucideArrowRight,
  };

  /** Erro aparece depois que o campo foi visitado ou após tentar enviar. */
  protected showError(name: 'email' | 'password'): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }

  private loadDevUsers(): void {
    this.devUsersLoading.set(true);
    this.auth
      .listDevUsers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (users) => {
          this.devUsers.set(users);
          this.devUsersLoading.set(false);
        },
        error: () => {
          this.devUsersError.set('Acesso rápido indisponível neste ambiente.');
          this.devUsersLoading.set(false);
        },
      });
  }

  togglePassword(): void {
    this.showPassword.set(!this.showPassword());
  }

  quickLogin(email: string): void {
    this.mfaRequired.set(false);
    this.mfaCode.set('');
    this.form.setValue({ email, password: 'Test@1234' });
    this.submit();
  }

  submit(): void {
    if (this.loading()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      const first = this.form.controls.email.invalid ? 'login-email' : 'login-password';
      if (isPlatformBrowser(this.platformId)) document.getElementById(first)?.focus();
      return;
    }
    if (this.mfaRequired() && !/^\d{6}$/.test(this.mfaCode())) {
      this.error.set('Digite os seis dígitos do seu aplicativo autenticador.');
      return;
    }
    this.confirmationRequired.set(false);
    this.loading.set(true);
    this.error.set(undefined);

    const { email, password } = this.form.getRawValue();
    this.auth
      .login({ email, password, code: this.mfaRequired() ? this.mfaCode() : undefined })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.loading.set(false);
          // Usar role da resposta, não do AppState (para evitar timing issues)
          const role = response.user.role;
          const dashboardPath = this.roleDashboardMap[role] || 'client';
          this.router.navigate(['/admin/dashboard', dashboardPath]).catch((err) => {
            console.error('[LoginComponent] Erro ao navegar:', err);
            this.error.set('Erro ao redirecionar. Tente novamente.');
          });
        },
        error: (err: HttpErrorResponse | Error) => {
          this.loading.set(false);
          this.error.set(this.extractMessage(err));
        },
      });
  }

  private extractMessage(err: HttpErrorResponse | Error): string {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 401) return 'Email ou senha incorretos.';
      if (err.status === 429) return 'Muitas tentativas. Aguarde um minuto.';
      if (err.status === 0) return 'Sem conexão com o servidor.';
      const body = err.error as { message?: string; errors?: string[] } | null;
      if (body?.message === 'EMAIL_NOT_CONFIRMED') {
        this.confirmationRequired.set(true);
        this.mfaRequired.set(false);
        this.mfaCode.set('');
        return 'Confirme seu e-mail antes de entrar.';
      }
      if (body?.message === 'MFA_REQUIRED' || body?.message === 'MFA_INVALID') {
        this.mfaRequired.set(true);
        this.mfaCode.set('');
        return body.message === 'MFA_INVALID'
          ? 'Código inválido ou expirado. Tente novamente.'
          : 'Digite o código do seu aplicativo autenticador.';
      }
      if (body?.errors?.length) return body.errors.join(' · ');
      if (body?.message) return body.message;
      return `Erro ${err.status}`;
    }
    return err.message ?? 'Falha no login';
  }
}
