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

@Component({
  selector: 'app-register',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, BrandMarkComponent],
  template: `
    <div class="auth-page">
      <div class="auth-card max-w-md">
        <div class="auth-brand">
          <app-brand-mark [prominent]="true" />
        </div>
        <section class="p-6 sm:p-8">
          <!-- Cabeçalho -->
          <div class="mb-8">
            <h1 class="text-3xl">Criar Conta</h1>
            <p class="text-muted mt-2">Junte-se a milhares de usuários</p>
          </div>

          <!-- Formulário -->
          <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-6">
            @if (clientChoice()) {
              <fieldset class="space-y-2">
                <legend class="form-label">Como você quer usar a 123VOZ?</legend>
                <label
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-current/20 p-3"
                >
                  <input type="radio" formControlName="intent" value="CLIENT" />
                  Cliente — quero fazer pedidos
                </label>
                <label
                  class="flex cursor-pointer items-center gap-2 rounded-lg border border-current/20 p-3"
                >
                  <input type="radio" formControlName="intent" value="APPLICANT" />
                  Quero ser locutor, produtor ou revendedor
                </label>
              </fieldset>
            }
            <!-- Nome Input -->
            <div class="group">
              <label class="block text-sm font-medium text-foreground mb-2">
                Nome <span class="text-muted">(opcional)</span>
              </label>
              <div class="relative">
                <input
                  type="text"
                  formControlName="name"
                  autocomplete="name"
                  placeholder="Seu nome completo"
                  maxlength="100"
                  class="form-input py-3"
                />
              </div>
            </div>

            <!-- Email Input -->
            <div class="group">
              <label class="block text-sm font-medium text-foreground mb-2"> Email </label>
              <div class="relative">
                <input
                  type="email"
                  formControlName="email"
                  autocomplete="email"
                  placeholder="seu@email.com"
                  class="form-input py-3"
                  required
                />
                @if (form.get('email')?.valid && form.get('email')?.touched) {
                  <span class="absolute right-3 top-3 text-green-700 dark:text-green-300">✓</span>
                }
              </div>
              @if (form.get('email')?.invalid && form.get('email')?.touched) {
                <p class="text-xs text-red-700 dark:text-red-300 mt-1">
                  {{
                    form.get('email')?.errors?.['required']
                      ? 'Email é obrigatório'
                      : 'Email inválido'
                  }}
                </p>
              }
            </div>

            <!-- Senha Input -->
            <div class="group">
              <label class="block text-sm font-medium text-foreground mb-2"> Senha </label>
              <div class="relative">
                <input
                  [type]="showPassword() ? 'text' : 'password'"
                  formControlName="password"
                  autocomplete="new-password"
                  placeholder="••••••••"
                  class="form-input py-3 pr-12"
                  required
                />
                <button
                  type="button"
                  (click)="togglePassword()"
                  [attr.aria-label]="showPassword() ? 'Ocultar senha' : 'Mostrar senha'"
                  class="absolute right-3 top-3 text-muted hover:text-brand transition-colors"
                >
                  @if (showPassword()) {
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke-width="1.5"
                      stroke="currentColor"
                      class="w-5 h-5"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.244 7.244 3.228 3.228m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88"
                      />
                    </svg>
                  } @else {
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke-width="1.5"
                      stroke="currentColor"
                      class="w-5 h-5"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z"
                      />
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                      />
                    </svg>
                  }
                </button>
              </div>
              <p class="text-xs text-muted mt-2">Mínimo 8 caracteres</p>
              @if (form.get('password')?.invalid && form.get('password')?.touched) {
                <p class="text-xs text-red-700 dark:text-red-300 mt-1">
                  Senha deve ter no mínimo 8 caracteres
                </p>
              }
            </div>

            <!-- Termos -->
            <div class="flex items-start">
              <input
                type="checkbox"
                id="terms"
                class="mt-1 w-4 h-4 rounded border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-foreground focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white"
              />
              <label for="terms" class="ml-3 text-sm text-muted">
                Concordo com os
                <a
                  href="#"
                  class="font-medium text-neutral-900 dark:text-foreground hover:underline"
                  >Termos de Serviço</a
                >
                e
                <a
                  href="#"
                  class="font-medium text-neutral-900 dark:text-foreground hover:underline"
                  >Política de Privacidade</a
                >
              </label>
            </div>

            <!-- Mensagem de Erro -->
            @if (error()) {
              <div
                class="px-4 py-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-lg text-sm text-red-700 dark:text-red-300 flex items-start gap-3"
              >
                <span class="text-lg flex-shrink-0">⚠️</span>
                <span>{{ error() }}</span>
              </div>
            }

            <!-- Botão Criar Conta -->
            <button
              type="submit"
              [disabled]="form.invalid || loading()"
              class="btn-primary w-full py-3"
            >
              @if (loading()) {
                <div
                  class="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"
                ></div>
                <span>Criando conta...</span>
              } @else {
                <span>Criar Conta</span>
                <span>→</span>
              }
            </button>
          </form>

          <!-- Divisor -->
          <div class="relative my-8">
            <div class="absolute inset-0 flex items-center">
              <div class="w-full border-t border-border"></div>
            </div>
            <div class="relative flex justify-center text-sm">
              <span class="px-2 bg-surface text-muted">Ou</span>
            </div>
          </div>

          <!-- Link Login -->
          <div class="text-center">
            <p class="text-muted">
              Já tem uma conta?
              <a
                routerLink="/auth/login"
                class="font-semibold text-neutral-900 dark:text-foreground hover:underline transition-colors"
              >
                Entrar agora
              </a>
            </p>
          </div>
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

  readonly clientChoice = signal(false);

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
    if (this.form.invalid) return;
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
