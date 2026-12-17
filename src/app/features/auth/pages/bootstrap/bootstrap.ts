import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BrandMarkComponent } from '../../../../shared/components/brand-mark/brand-mark';
import { AuthService } from '../../../../core/services/auth';
import { AppStateService } from '../../../../core/services/app-state';
import { UserRole } from '../../../../core/models/user.model';
import {
  LucideDynamicIcon,
  LucideEye,
  LucideEyeOff,
  LucideShieldCheck,
  LucideTriangleAlert,
} from '@lucide/angular';

@Component({
  selector: 'app-bootstrap',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, BrandMarkComponent, LucideDynamicIcon],
  template: `
    <div class="auth-page">
      <div class="auth-card max-w-md">
        <div class="auth-brand">
          <app-brand-mark [prominent]="true" />
        </div>
        <section class="p-6 sm:p-8">
          <div class="mb-6">
            <span
              class="mb-4 grid size-12 place-items-center rounded-md bg-brand-subtle text-brand"
              aria-hidden="true"
            >
              <svg [lucideIcon]="icons.shield" class="size-6"></svg>
            </span>
            <h1 class="text-[28px] tracking-tight">Inicializar sistema</h1>
            <p class="mt-2 text-sm text-muted">Crie o primeiro superadmin.</p>
          </div>

          <div class="alert alert-warning mb-6">
            <svg [lucideIcon]="icons.alert" class="mt-0.5 size-4 shrink-0" aria-hidden="true"></svg>
            <p>Esta operação só pode ser feita uma vez. Guarde as credenciais com segurança.</p>
          </div>

          <form [formGroup]="form" (ngSubmit)="submit()" class="auth-stagger space-y-5" novalidate>
            <div>
              <label for="bootstrap-name" class="form-label">
                Nome <span class="font-normal text-muted">(opcional)</span>
              </label>
              <input
                id="bootstrap-name"
                type="text"
                formControlName="name"
                autocomplete="name"
                maxlength="100"
                class="form-input h-12 px-4"
              />
            </div>

            <div>
              <label for="bootstrap-email" class="form-label">E-mail</label>
              <input
                id="bootstrap-email"
                type="email"
                formControlName="email"
                autocomplete="email"
                inputmode="email"
                class="form-input h-12 px-4"
                [attr.aria-describedby]="showError('email') ? 'bootstrap-email-error' : null"
                required
              />
              @if (showError('email')) {
                <p id="bootstrap-email-error" class="form-error">
                  {{
                    form.controls.email.errors?.['required']
                      ? 'Informe o e-mail.'
                      : 'Confira o formato do e-mail.'
                  }}
                </p>
              }
            </div>

            <div>
              <label for="bootstrap-password" class="form-label">Senha</label>
              <div class="relative">
                <input
                  id="bootstrap-password"
                  [type]="showPassword() ? 'text' : 'password'"
                  formControlName="password"
                  autocomplete="new-password"
                  class="form-input h-12 px-4 pr-12"
                  aria-describedby="bootstrap-password-hint"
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
                <p id="bootstrap-password-hint" class="form-error">Use pelo menos 8 caracteres.</p>
              } @else {
                <p id="bootstrap-password-hint" class="form-hint">Pelo menos 8 caracteres.</p>
              }
            </div>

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
              class="btn-primary h-12 w-full"
            >
              @if (loading()) {
                <span
                  class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                  aria-hidden="true"
                ></span>
                Inicializando…
              } @else {
                Criar superadmin
              }
            </button>
          </form>

          <p class="mt-8 border-t border-border pt-6 text-center text-xs text-muted">
            Depois de criar o superadmin, você vai para o painel administrativo.
          </p>
        </section>
      </div>
    </div>
  `,
})
export class BootstrapComponent {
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
    shield: LucideShieldCheck,
    alert: LucideTriangleAlert,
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
    name: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
  });

  togglePassword(): void {
    this.showPassword.set(!this.showPassword());
  }

  submit(): void {
    if (this.loading()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.error.set(undefined);

    const { email, password, name } = this.form.getRawValue();
    this.auth
      .superAdminBootstrap({ email, password, name: name.trim() || undefined })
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
            console.error('[BootstrapComponent] Erro ao navegar:', err);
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
      if (err.status === 409) {
        const body = err.error as { message?: string } | null;
        if (body?.message?.includes('inicializado')) {
          return 'Sistema já foi inicializado. Faça login na sua conta.';
        }
        return 'Email já cadastrado.';
      }
      if (err.status === 429) return 'Muitas tentativas. Aguarde um minuto.';
      if (err.status === 0) return 'Sem conexão com o servidor.';
      const body = err.error as { message?: string; errors?: string[] } | null;
      if (body?.errors?.length) return body.errors.join(' · ');
      if (body?.message) return body.message;
      return `Erro ${err.status}`;
    }
    return err.message ?? 'Falha na inicialização';
  }
}
