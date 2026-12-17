import { isPlatformBrowser } from '@angular/common';
import { ApiService } from '../../../../core/services/api';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  PLATFORM_ID,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BrandMarkComponent } from '../../../../shared/components/brand-mark/brand-mark';
import { AuthService } from '../../../../core/services/auth';
import { AppStateService } from '../../../../core/services/app-state';
import { UserRole } from '../../../../core/models/user.model';
import {
  LucideArrowRight,
  LucideCircleAlert,
  LucideDynamicIcon,
  LucideEye,
  LucideEyeOff,
} from '@lucide/angular';

@Component({
  selector: 'app-register',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, BrandMarkComponent, LucideDynamicIcon],
  template: `
    <div class="auth-page">
      <div class="auth-card max-w-md">
        <div class="auth-brand">
          <app-brand-mark [prominent]="true" />
        </div>
        <section class="p-6 sm:p-8">
          <div class="mb-8">
            <h1 class="text-[28px] tracking-tight">Criar conta</h1>
            <p class="mt-2 text-sm text-muted">Junte-se a milhares de usuários.</p>
          </div>

          <form [formGroup]="form" (ngSubmit)="submit()" class="auth-stagger space-y-5" novalidate>
            <!-- Space is held from the server render so the form does not jump when the policy arrives. -->
            @if (clientChoice() !== false) {
              <fieldset
                class="space-y-2 transition-opacity duration-200"
                [class.opacity-0]="clientChoice() === null"
                [attr.inert]="clientChoice() === null ? '' : null"
                [attr.aria-hidden]="clientChoice() === null ? 'true' : null"
              >
                <legend class="form-label">Como você quer usar a 123VOZ?</legend>
                <label class="choice-option">
                  <input type="radio" name="intent" formControlName="intent" value="CLIENT" />
                  Cliente — quero fazer pedidos
                </label>
                <label class="choice-option">
                  <input type="radio" name="intent" formControlName="intent" value="APPLICANT" />
                  Quero ser locutor, produtor ou revendedor
                </label>
              </fieldset>
            }

            <div>
              <label for="register-name" class="form-label">
                Nome <span class="font-normal text-muted">(opcional)</span>
              </label>
              <input
                id="register-name"
                type="text"
                formControlName="name"
                autocomplete="name"
                maxlength="100"
                class="form-input h-12 px-4"
              />
            </div>

            <div>
              <label for="register-email" class="form-label">E-mail</label>
              <input
                id="register-email"
                type="email"
                formControlName="email"
                autocomplete="email"
                inputmode="email"
                placeholder="seu@email.com"
                class="form-input h-12 px-4"
                [attr.aria-describedby]="showError('email') ? 'register-email-error' : null"
                required
              />
              @if (showError('email')) {
                <p id="register-email-error" class="form-error">
                  {{
                    form.controls.email.errors?.['required']
                      ? 'Informe seu e-mail.'
                      : 'Confira o formato do e-mail.'
                  }}
                </p>
              }
            </div>

            <div>
              <label for="register-password" class="form-label">Senha</label>
              <div class="relative">
                <input
                  id="register-password"
                  [type]="showPassword() ? 'text' : 'password'"
                  formControlName="password"
                  autocomplete="new-password"
                  class="form-input h-12 px-4 pr-12"
                  aria-describedby="register-password-hint"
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
                <p id="register-password-hint" class="form-error">Use de 8 a 72 caracteres.</p>
              } @else {
                <p id="register-password-hint" class="form-hint">Pelo menos 8 caracteres.</p>
              }
            </div>

            <label class="flex items-start gap-3 text-sm text-muted">
              <input type="checkbox" id="terms" class="mt-0.5 size-4 shrink-0" />
              <span>
                Concordo com os
                <strong class="font-medium text-foreground">Termos de Serviço</strong> e a
                <strong class="font-medium text-foreground">Política de Privacidade</strong>.
              </span>
            </label>

            @if (error()) {
              <div class="alert alert-danger" role="alert">
                <svg
                  [lucideIcon]="icons.alert"
                  class="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                ></svg>
                <p>{{ error() }}</p>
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
                Criando conta…
              } @else {
                Criar conta
                <svg [lucideIcon]="icons.arrow" class="size-4" aria-hidden="true"></svg>
              }
            </button>
          </form>

          <p class="mt-6 text-center text-sm text-muted">
            Já tem uma conta?
            <a routerLink="/auth/login" class="text-link font-semibold">Entrar</a>
          </p>
        </section>
      </div>
    </div>
  `,
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly appState = inject(AppStateService);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(false);
  readonly error = signal<string | undefined>(undefined);
  readonly showPassword = signal(false);
  protected readonly icons = {
    eye: LucideEye,
    eyeOff: LucideEyeOff,
    alert: LucideCircleAlert,
    arrow: LucideArrowRight,
  };

  protected showError(name: 'email' | 'password'): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }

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
    intent: this.fb.nonNullable.control<'CLIENT' | 'APPLICANT'>('APPLICANT'),
    name: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
  });

  /** null while the registration policy loads, so the choice keeps its space. */
  readonly clientChoice = signal<boolean | null>(null);

  constructor() {
    const api = inject(ApiService);
    if (isPlatformBrowser(inject(PLATFORM_ID))) {
      api
        .get<{ clientChoice: boolean }>('/registration-policy/options')
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (result) => this.clientChoice.set(result.clientChoice),
          error: () => this.clientChoice.set(false),
        });
    }
  }

  togglePassword(): void {
    this.showPassword.set(!this.showPassword());
  }

  submit(): void {
    if (this.loading()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      const first = this.form.controls.email.invalid ? 'register-email' : 'register-password';
      document.getElementById(first)?.focus();
      return;
    }
    this.loading.set(true);
    this.error.set(undefined);

    const { email, password, name, intent } = this.form.getRawValue();
    this.auth
      .register({
        email,
        password,
        intent: this.clientChoice() ? intent : undefined,
        name: name.trim() || undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.loading.set(false);
          if ('confirmationRequired' in response) {
            this.router.navigate(['/auth/confirm-email'], {
              state: { emailSent: response.emailSent },
            });
            return;
          }
          const role = response.user.role;
          const dashboardPath = this.roleDashboardMap[role] || 'client';
          this.router.navigate(['/admin/dashboard', dashboardPath]).catch((err) => {
            console.error('[RegisterComponent] Erro ao navegar:', err);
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
      if (err.status === 409 && err.error?.message === 'Email already registered')
        return 'Email já cadastrado.';
      if (err.status === 429) return 'Muitas tentativas. Aguarde um minuto.';
      if (err.status === 0) return 'Sem conexão com o servidor.';
      const body = err.error as { message?: string; errors?: string[] } | null;
      if (body?.errors?.length) return body.errors.join(' · ');
      if (body?.message) return body.message;
      return `Erro ${err.status}`;
    }
    return err.message ?? 'Falha no registro';
  }
}
