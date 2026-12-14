import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../../core/services/auth';
import { BrandMarkComponent } from '../../../../shared/components/brand-mark/brand-mark';

@Component({
  selector: 'app-forgot-password',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, BrandMarkComponent],
  template: `
    <div class="auth-page">
      <div class="auth-card max-w-md">
        <div class="auth-brand">
          <app-brand-mark [prominent]="true" />
        </div>
        <section class="p-6 sm:p-8">
          <div class="mb-8">
            <h1 class="text-3xl">Esqueci minha senha</h1>
            <p class="text-muted mt-2">
              Informe seu email e enviaremos um link para redefinir sua senha.
            </p>
          </div>

          @if (sent()) {
            <div
              class="rounded-xl border border-green-500/30 bg-green-500/10 p-6 text-center space-y-3"
            >
              <div class="text-4xl">📬</div>
              <p class="text-green-700 dark:text-green-300 font-semibold">Email enviado!</p>
              <p class="text-sm text-muted">
                Se o endereço
                <strong class="text-foreground">{{ submittedEmail() }}</strong> estiver cadastrado,
                você receberá um link em alguns minutos.
              </p>
              <p class="text-xs text-muted">Verifique também a caixa de spam.</p>
            </div>
            <div class="mt-6 text-center">
              <a
                routerLink="/auth/login"
                class="text-sm text-muted hover:text-brand transition-colors"
              >
                ← Voltar para o login
              </a>
            </div>
          } @else {
            <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-6">
              <div>
                <label class="block text-sm font-medium text-foreground mb-2">Email</label>
                <input
                  type="email"
                  formControlName="email"
                  autocomplete="email"
                  placeholder="seu@email.com"
                  class="form-input py-3"
                />
                @if (form.get('email')?.invalid && form.get('email')?.touched) {
                  <p class="mt-1 text-xs text-red-700 dark:text-red-300">Email inválido</p>
                }
              </div>

              @if (error()) {
                <div
                  class="px-4 py-3 bg-red-900/20 border border-red-800/50 rounded-lg text-sm text-red-700 dark:text-red-300"
                >
                  {{ error() }}
                </div>
              }

              <button
                type="submit"
                [disabled]="form.invalid || loading()"
                class="btn-primary w-full py-3"
              >
                @if (loading()) {
                  <div
                    class="w-4 h-4 border-2 border-neutral-400 border-t-neutral-900 rounded-full animate-spin"
                  ></div>
                  <span>Enviando...</span>
                } @else {
                  <span>Enviar link de redefinição</span>
                }
              </button>

              <div class="text-center">
                <a
                  routerLink="/auth/login"
                  class="text-sm text-muted hover:text-brand transition-colors"
                >
                  ← Voltar para o login
                </a>
              </div>
            </form>
          }
        </section>
      </div>
    </div>
  `,
})
export class ForgotPasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly sent = signal(false);
  readonly submittedEmail = signal('');

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  submit(): void {
    if (this.form.invalid) return;
    const { email } = this.form.getRawValue();
    this.loading.set(true);
    this.error.set(null);

    this.authService
      .forgotPassword(email)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.submittedEmail.set(email);
          this.sent.set(true);
        },
        error: () => {
          this.loading.set(false);
          // Não revelar se o email existe — mostrar sucesso genérico igualmente
          this.submittedEmail.set(email);
          this.sent.set(true);
        },
      });
  }
}
