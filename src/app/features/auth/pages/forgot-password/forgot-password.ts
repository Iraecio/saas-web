import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../../core/services/auth';
import { BrandMarkComponent } from '../../../../shared/components/brand-mark/brand-mark';
import { UiSuccessMarkComponent } from '../../../../shared/ui/success-mark/ui-success-mark';
import { LucideArrowLeft, LucideDynamicIcon } from '@lucide/angular';

@Component({
  selector: 'app-forgot-password',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    BrandMarkComponent,
    LucideDynamicIcon,
    UiSuccessMarkComponent,
  ],
  template: `
    <div class="auth-page">
      <div class="auth-card max-w-md">
        <div class="auth-brand">
          <app-brand-mark [prominent]="true" />
        </div>
        <section class="p-6 sm:p-8">
          <div class="mb-8">
            <h1 class="text-[28px] tracking-tight">Esqueci minha senha</h1>
            <p class="mt-2 text-sm text-muted">
              Informe seu e-mail e enviaremos um link para criar uma nova senha.
            </p>
          </div>

          @if (sent()) {
            <div class="space-y-4 text-center" role="status">
              <ui-success-mark class="mx-auto" />
              <div class="space-y-2">
                <p class="text-lg font-semibold text-foreground">Confira seu e-mail</p>
                <p class="text-sm text-muted">
                  Se
                  <strong class="font-medium text-foreground">{{ submittedEmail() }}</strong>
                  estiver cadastrado, o link chega em alguns minutos. Olhe também a caixa de spam.
                </p>
              </div>
            </div>
            <a
              routerLink="/auth/login"
              class="text-link mt-8 inline-flex items-center gap-1.5 text-sm"
            >
              <svg [lucideIcon]="backIcon" class="size-4" aria-hidden="true"></svg>
              Voltar para o login
            </a>
          } @else {
            <form
              [formGroup]="form"
              (ngSubmit)="submit()"
              class="auth-stagger space-y-6"
              novalidate
            >
              <div>
                <label for="forgot-email" class="form-label">E-mail</label>
                <input
                  id="forgot-email"
                  type="email"
                  formControlName="email"
                  autocomplete="email"
                  inputmode="email"
                  placeholder="seu@email.com"
                  class="form-input h-12 px-4"
                  [attr.aria-describedby]="emailInvalid() ? 'forgot-email-error' : null"
                />
                @if (emailInvalid()) {
                  <p id="forgot-email-error" class="form-error">Confira o formato do e-mail.</p>
                }
              </div>

              @if (error()) {
                <div class="alert alert-danger" role="alert">{{ error() }}</div>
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
                  Enviando…
                } @else {
                  Enviar link de redefinição
                }
              </button>

              <a
                routerLink="/auth/login"
                class="text-link inline-flex items-center gap-1.5 text-sm"
              >
                <svg [lucideIcon]="backIcon" class="size-4" aria-hidden="true"></svg>
                Voltar para o login
              </a>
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
  protected readonly backIcon = LucideArrowLeft;

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  protected emailInvalid(): boolean {
    const control = this.form.controls.email;
    return control.invalid && control.touched;
  }

  submit(): void {
    if (this.loading()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      document.getElementById('forgot-email')?.focus();
      return;
    }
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
