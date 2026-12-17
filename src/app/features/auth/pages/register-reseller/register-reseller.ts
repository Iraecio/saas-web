import { BrandMarkComponent } from '../../../../shared/components/brand-mark/brand-mark';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../../core/services/auth';

@Component({
  selector: 'app-register-reseller',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, BrandMarkComponent],
  template: `
    <div class="auth-page">
      <div class="auth-card max-w-md">
        <div class="auth-brand">
          <app-brand-mark [prominent]="true" />
        </div>
        <section class="p-6 sm:p-8">
          @if (defaultDomain()) {
            <!-- Tela de confirmação -->
            <div class="text-center space-y-6">
              <div
                class="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto"
              >
                <span class="text-3xl">✓</span>
              </div>
              <h1 class="text-2xl">Revenda criada!</h1>
              <p class="text-muted">Seu subdomínio padrão foi gerado:</p>
              <div
                class="px-4 py-3 bg-surface-subtle rounded-lg border border-border font-mono text-green-700 dark:text-green-300 text-sm break-all"
              >
                {{ defaultDomain() }}
              </div>
              <p class="text-muted text-sm">
                Guarde esse endereço — seus clientes vão acessar a plataforma por ele.
              </p>
              @if (confirmationRequired()) {
                <a routerLink="/auth/confirm-email" class="btn-secondary w-full">Confirmar e-mail</a>
              }
              <a routerLink="/auth/login" class="btn-primary w-full py-3"> Ir para o login → </a>
            </div>
          } @else {
            <!-- Formulário de cadastro -->
            <div class="mb-8">
              <h1 class="text-3xl">Criar revenda</h1>
              <p class="text-muted mt-2">Cadastre sua empresa revendedora</p>
            </div>

            <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-5">
              <div>
                <label class="block text-sm font-medium text-foreground mb-2">Nome completo</label>
                <input
                  type="text"
                  formControlName="name"
                  placeholder="Seu nome"
                  class="form-input py-3"
                />
                @if (form.get('name')?.invalid && form.get('name')?.touched) {
                  <p class="text-xs text-red-700 dark:text-red-300 mt-1">Nome é obrigatório</p>
                }
              </div>

              <div>
                <label class="block text-sm font-medium text-foreground mb-2"
                  >Nome da empresa (opcional)</label
                >
                <input
                  type="text"
                  formControlName="companyName"
                  placeholder="Empresa LTDA"
                  class="form-input py-3"
                />
              </div>

              <div>
                <label class="block text-sm font-medium text-foreground mb-2">Email</label>
                <input
                  type="email"
                  formControlName="email"
                  placeholder="seu@email.com"
                  class="form-input py-3"
                />
                @if (form.get('email')?.invalid && form.get('email')?.touched) {
                  <p class="text-xs text-red-700 dark:text-red-300 mt-1">
                    Email válido é obrigatório
                  </p>
                }
              </div>

              <div>
                <label class="block text-sm font-medium text-foreground mb-2">Senha</label>
                <input
                  type="password"
                  formControlName="password"
                  placeholder="Mínimo 8 caracteres"
                  class="form-input py-3"
                />
                @if (form.get('password')?.invalid && form.get('password')?.touched) {
                  <p class="text-xs text-red-700 dark:text-red-300 mt-1">Mínimo 8 caracteres</p>
                }
              </div>

              @if (error()) {
                <div
                  class="px-4 py-3 bg-red-900/20 border border-red-800/50 rounded-lg text-sm text-red-700 dark:text-red-300 flex gap-3"
                >
                  <span>⚠️</span><span>{{ error() }}</span>
                </div>
              }

              <button
                type="submit"
                [disabled]="form.invalid || loading()"
                class="btn-primary w-full py-3"
              >
                @if (loading()) {
                  <div
                    class="w-4 h-4 border-2 border-neutral-900 border-t-transparent rounded-full animate-spin"
                  ></div>
                  <span>Criando...</span>
                } @else {
                  <span>Criar revenda</span>
                }
              </button>
            </form>

            <div class="mt-6 text-center">
              <p class="text-muted text-sm">
                Já tem conta?
                <a routerLink="/auth/login" class="text-foreground hover:underline">Entrar</a>
              </p>
            </div>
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

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    companyName: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  submit(): void {
    if (this.form.invalid) return;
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
