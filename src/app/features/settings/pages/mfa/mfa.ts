import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../core/services/auth';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  template: `
    <section class="m-6 max-w-lg space-y-4 rounded-lg border border-border bg-surface p-5">
      <h2 class="text-lg">Autenticação em duas etapas</h2>
      <p class="text-muted">Proteja o login com um código gerado por um aplicativo autenticador.</p>
      <form class="space-y-4" (ngSubmit)="submit()">
        <div>
          <label class="form-label" for="mfa-password">Senha atual</label>
          <input
            id="mfa-password"
            class="form-input"
            type="password"
            autocomplete="current-password"
            [formControl]="password"
          />
        </div>
        @if (enrollment(); as factor) {
          <p>
            Adicione uma conta à sua aplicação autenticadora usando esta chave. Não a compartilhe.
          </p>
          <p class="break-all rounded-md bg-surface-subtle p-3 font-mono">{{ factor.secret }}</p>
          <div>
            <label class="form-label" for="mfa-code">Código de seis dígitos</label>
            <input
              id="mfa-code"
              class="form-input"
              inputmode="numeric"
              autocomplete="one-time-code"
              maxlength="6"
              [formControl]="code"
            />
          </div>
        }
        <button
          class="btn-primary"
          type="submit"
          [disabled]="busy() || password.invalid || (!!enrollment() && code.invalid)"
        >
          {{
            busy()
              ? 'Aguarde…'
              : enrollment()
                ? 'Confirmar e entrar novamente'
                : 'Configurar autenticador'
          }}
        </button>
        @if (error()) {
          <p role="alert" class="text-red-700 dark:text-red-300">{{ error() }}</p>
        }
      </form>
    </section>
  `,
})
export class MfaSettingsPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly password = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.minLength(8)],
  });
  readonly code = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.pattern(/^\d{6}$/)],
  });
  readonly enrollment = signal<{ factorId: string; secret: string } | null>(null);
  readonly busy = signal(false);
  readonly error = signal('');

  submit(): void {
    const enrollment = this.enrollment();
    if (this.busy() || this.password.invalid || (enrollment && this.code.invalid)) return;
    this.busy.set(true);
    this.error.set('');
    const finished = () => this.busy.set(false);
    if (enrollment) {
      this.auth
        .confirmTotp(this.password.value, enrollment.factorId, this.code.value)
        .pipe(takeUntilDestroyed(this.destroyRef), finalize(finished))
        .subscribe({
          next: () => {
            this.enrollment.set(null);
            this.password.reset();
            this.router.navigate(['/auth/login']);
          },
          error: () => this.error.set('Não foi possível confirmar. Confira a senha e o código.'),
        });
      return;
    }
    this.auth
      .enrollTotp(this.password.value)
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(finished))
      .subscribe({
        next: (factor) => this.enrollment.set(factor),
        error: () =>
          this.error.set(
            'Não foi possível configurar. Confira a senha ou se já existe um autenticador ativo.',
          ),
      });
  }
}
