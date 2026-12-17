import { BrandMarkComponent } from '../../../../shared/components/brand-mark/brand-mark';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../../core/services/auth';
import { UiSuccessMarkComponent } from '../../../../shared/ui/success-mark/ui-success-mark';
import { LucideArrowRight, LucideCircleAlert, LucideDynamicIcon } from '@lucide/angular';

@Component({
  selector: 'app-register-reseller',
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
          @if (defaultDomain()) {
            <div class="space-y-5 text-center" role="status">
              <ui-success-mark class="mx-auto" />
              <div class="space-y-2">
                <h1 class="text-2xl">Revenda criada</h1>
                <p class="text-sm text-muted">Seu subdomínio padrão foi gerado:</p>
              </div>
              <p
                class="break-all rounded-md bg-surface-subtle px-4 py-3 font-mono text-sm text-foreground"
                [style.box-shadow]="'inset 0 0 0 1px var(--ui-border)'"
              >
                {{ defaultDomain() }}
              </p>
              <p class="text-sm text-muted">
                Guarde esse endereço: seus clientes vão acessar a plataforma por ele.
              </p>
              @if (confirmationRequired()) {
                <a routerLink="/auth/confirm-email" class="btn-secondary h-11 w-full">
                  Confirmar e-mail
                </a>
              }
              <a routerLink="/auth/login" class="btn-primary h-12 w-full">
                Ir para o login
                <svg [lucideIcon]="icons.arrow" class="size-4" aria-hidden="true"></svg>
              </a>
            </div>
          } @else {
            <div class="mb-8">
              <h1 class="text-[28px] tracking-tight">Criar revenda</h1>
              <p class="mt-2 text-sm text-muted">Cadastre sua empresa revendedora.</p>
            </div>

            <form
              [formGroup]="form"
              (ngSubmit)="submit()"
              class="auth-stagger space-y-5"
              novalidate
            >
              <div>
                <label for="reseller-name" class="form-label">Nome completo</label>
                <input
                  id="reseller-name"
                  type="text"
                  formControlName="name"
                  autocomplete="name"
                  class="form-input h-12 px-4"
                  [attr.aria-describedby]="showError('name') ? 'reseller-name-error' : null"
                />
                @if (showError('name')) {
                  <p id="reseller-name-error" class="form-error">Informe seu nome.</p>
                }
              </div>

              <div>
                <label for="reseller-company" class="form-label">
                  Nome da empresa <span class="font-normal text-muted">(opcional)</span>
                </label>
                <input
                  id="reseller-company"
                  type="text"
                  formControlName="companyName"
                  autocomplete="organization"
                  class="form-input h-12 px-4"
                />
              </div>

              <div>
                <label for="reseller-email" class="form-label">E-mail</label>
                <input
                  id="reseller-email"
                  type="email"
                  formControlName="email"
                  autocomplete="email"
                  inputmode="email"
                  placeholder="seu@email.com"
                  class="form-input h-12 px-4"
                  [attr.aria-describedby]="showError('email') ? 'reseller-email-error' : null"
                />
                @if (showError('email')) {
                  <p id="reseller-email-error" class="form-error">Informe um e-mail válido.</p>
                }
              </div>

              <div>
                <label for="reseller-password" class="form-label">Senha</label>
                <input
                  id="reseller-password"
                  type="password"
                  formControlName="password"
                  autocomplete="new-password"
                  class="form-input h-12 px-4"
                  aria-describedby="reseller-password-hint"
                />
                @if (showError('password')) {
                  <p id="reseller-password-hint" class="form-error">Use pelo menos 8 caracteres.</p>
                } @else {
                  <p id="reseller-password-hint" class="form-hint">Pelo menos 8 caracteres.</p>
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
                  Criando…
                } @else {
                  Criar revenda
                }
              </button>
            </form>

            <p class="mt-6 text-center text-sm text-muted">
              Já tem conta?
              <a routerLink="/auth/login" class="text-link font-semibold">Entrar</a>
            </p>
          }
        </section>
      </div>
    </div>
  `,
})
export class RegisterResellerComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(false);
  readonly error = signal<string | undefined>(undefined);
  readonly confirmationRequired = signal(false);
  readonly defaultDomain = signal<string | undefined>(undefined);
  protected readonly icons = { arrow: LucideArrowRight, alert: LucideCircleAlert };

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    companyName: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  protected showError(name: 'name' | 'email' | 'password'): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }

  submit(): void {
    if (this.loading()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.error.set(undefined);

    const { name, companyName, email, password } = this.form.getRawValue();
    this.auth
      .registerReseller({ name, email, password, companyName: companyName || undefined })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.loading.set(false);
          this.confirmationRequired.set('confirmationRequired' in res);
          this.defaultDomain.set(res.defaultDomain);
        },
        error: (err: Error) => {
          this.loading.set(false);
          if (err.message?.includes('409') || err.message?.toLowerCase().includes('already')) {
            this.error.set('Este email já está cadastrado.');
          } else {
            this.error.set(err.message ?? 'Erro ao criar revenda.');
          }
        },
      });
  }
}
