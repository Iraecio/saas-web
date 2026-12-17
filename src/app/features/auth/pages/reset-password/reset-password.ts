import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../../core/services/auth';
import { BrandMarkComponent } from '../../../../shared/components/brand-mark/brand-mark';
import { UiSuccessMarkComponent } from '../../../../shared/ui/success-mark/ui-success-mark';
import { LucideDynamicIcon, LucideTriangleAlert } from '@lucide/angular';

@Component({
  selector: 'app-reset-password',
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
          @if (!token()) {
            <div class="space-y-4 text-center">
              <span
                class="mx-auto grid size-14 place-items-center rounded-full bg-warning-subtle text-warning"
                aria-hidden="true"
              >
                <svg [lucideIcon]="icons.alert" class="size-6"></svg>
              </span>
              <h1 class="text-xl">Link inválido</h1>
              <p class="text-sm text-muted">O link de redefinição é inválido ou expirou.</p>
              <a routerLink="/auth/forgot-password" class="btn-secondary h-11 w-full">
                Solicitar novo link
              </a>
            </div>
          } @else if (done()) {
            <div class="space-y-4 text-center" role="status">
              <ui-success-mark class="mx-auto" />
              <h1 class="text-xl">Senha redefinida</h1>
              <p class="text-sm text-muted">Sua nova senha foi salva. Entre para continuar.</p>
              <a routerLink="/auth/login" class="btn-primary mt-2 h-12 w-full">Ir para o login</a>
            </div>
          } @else {
            <div class="mb-8">
              <h1 class="text-[28px] tracking-tight">Nova senha</h1>
              <p class="mt-2 text-sm text-muted">Escolha uma senha forte para sua conta.</p>
            </div>

            <form
              [formGroup]="form"
              (ngSubmit)="submit()"
              class="auth-stagger space-y-5"
              novalidate
            >
              <div>
                <label for="reset-password" class="form-label">Nova senha</label>
                <input
                  id="reset-password"
                  [type]="showPwd() ? 'text' : 'password'"
                  formControlName="newPassword"
                  autocomplete="new-password"
                  class="form-input h-12 px-4"
                  aria-describedby="reset-password-hint"
                />
                @if (form.controls.newPassword.invalid && form.controls.newPassword.touched) {
                  <p id="reset-password-hint" class="form-error">Use pelo menos 8 caracteres.</p>
                } @else {
                  <p id="reset-password-hint" class="form-hint">Pelo menos 8 caracteres.</p>
                }
              </div>

              <div>
                <label for="reset-confirm" class="form-label">Confirmar senha</label>
                <input
                  id="reset-confirm"
                  [type]="showPwd() ? 'text' : 'password'"
                  formControlName="confirmNewPassword"
                  autocomplete="new-password"
                  class="form-input h-12 px-4"
                  [attr.aria-invalid]="mismatch() || null"
                  [attr.aria-describedby]="mismatch() ? 'reset-confirm-error' : null"
                />
                @if (mismatch()) {
                  <p id="reset-confirm-error" class="form-error">As senhas não coincidem.</p>
                }
              </div>

              <label class="flex items-center gap-2 text-sm text-muted">
                <input
                  type="checkbox"
                  class="size-4"
                  (change)="showPwd.set($any($event.target).checked)"
                />
                Mostrar senhas
              </label>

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
                  Salvando…
                } @else {
                  Redefinir senha
                }
              </button>
            </form>
          }
        </section>
      </div>
    </div>
  `,
})
export class ResetPasswordComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);

  readonly token = signal('');
  readonly loading = signal(false);
  readonly done = signal(false);
  readonly error = signal<string | null>(null);
  readonly showPwd = signal(false);
  protected readonly icons = { alert: LucideTriangleAlert };

  readonly form = this.fb.nonNullable.group(
    {
      newPassword: ['', [Validators.required, Validators.minLength(8)]],
      confirmNewPassword: ['', Validators.required],
    },
    {
      validators: (g) =>
        g.get('newPassword')?.value === g.get('confirmNewPassword')?.value
          ? null
          : { mismatch: true },
    },
  );

  ngOnInit(): void {
    // Tenta query params primeiro (rota normal após redirect do LoginComponent)
    let token =
      this.route.snapshot.queryParamMap.get('access_token') ||
      this.route.snapshot.queryParamMap.get('token') ||
      '';

    // Fallback: lê do hash fragment caso o Supabase redirecione direto aqui
    if (!token && isPlatformBrowser(this.platformId)) {
      const hash = window.location.hash.slice(1);
      if (hash) {
        const params = new URLSearchParams(hash);
        token = params.get('access_token') ?? '';
      }
    }

    this.token.set(token);
  }

  protected mismatch(): boolean {
    return !!this.form.errors?.['mismatch'] && this.form.controls.confirmNewPassword.touched;
  }

  submit(): void {
    if (this.loading()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { newPassword, confirmNewPassword } = this.form.getRawValue();
    this.loading.set(true);
    this.error.set(null);

    this.authService
      .resetPassword(this.token(), newPassword, confirmNewPassword)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.done.set(true);
        },
        error: (err: Error) => {
          this.loading.set(false);
          this.error.set(err.message ?? 'Link inválido ou expirado. Solicite um novo.');
        },
      });
  }
}
