import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  PLATFORM_ID,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../core/services/auth';
import { BrandMarkComponent } from '../../../../shared/components/brand-mark/brand-mark';
import { UiSuccessMarkComponent } from '../../../../shared/ui/success-mark/ui-success-mark';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ReactiveFormsModule, BrandMarkComponent, UiSuccessMarkComponent],
  template: `
    <div class="auth-page">
      <section class="auth-card max-w-md">
        <div class="auth-brand"><app-brand-mark [prominent]="true" /></div>
        <div class="space-y-5 p-6 sm:p-8">
          @if (confirmed()) {
            <div class="space-y-4 text-center" role="status">
              <ui-success-mark class="mx-auto" />
              <h1 class="text-2xl">E-mail confirmado</h1>
              <p class="text-sm text-muted">Você já pode entrar no painel.</p>
            </div>
          } @else {
            <div class="space-y-2">
              <h1 class="text-2xl">Confirme seu e-mail</h1>
              @if (!linkError() && !deliveryFailed()) {
                <p class="text-sm text-muted">
                  Abra o link que enviamos para confirmar seu e-mail. Confira também a pasta de
                  spam.
                </p>
              }
            </div>
            @if (linkError()) {
              <div class="alert alert-danger" role="alert">
                O link é inválido ou expirou. Solicite outro abaixo.
              </div>
            } @else if (deliveryFailed()) {
              <div class="alert alert-warning" role="alert">
                Sua conta foi criada, mas não foi possível enviar o link. Tente reenviar abaixo.
              </div>
            }
            <form class="space-y-3" (ngSubmit)="resend()">
              <div>
                <label for="confirmation-email" class="form-label">E-mail do cadastro</label>
                <input
                  id="confirmation-email"
                  class="form-input h-12 px-4"
                  type="email"
                  inputmode="email"
                  autocomplete="email"
                  [formControl]="email"
                />
              </div>
              <button
                class="btn-secondary h-11 w-full"
                type="submit"
                [disabled]="email.invalid || loading()"
                [attr.aria-busy]="loading() || null"
              >
                {{ loading() ? 'Enviando…' : 'Reenviar link' }}
              </button>
              <p role="status" class="text-sm text-muted empty:hidden">{{ feedback() }}</p>
            </form>
          }
          <a routerLink="/auth/login" class="btn-primary h-12 w-full">Ir para o login</a>
        </div>
      </section>
    </div>
  `,
})
export class ConfirmEmailPage {
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  readonly email = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.email],
  });
  readonly loading = signal(false);
  readonly feedback = signal('');
  readonly linkError = signal(false);
  readonly confirmed = signal(false);
  readonly deliveryFailed = signal(false);

  constructor() {
    const view = inject(DOCUMENT).defaultView;
    if (!isPlatformBrowser(inject(PLATFORM_ID)) || !view) return;
    const { location, history } = view;
    const fragment = new URLSearchParams(location.hash.slice(1));
    this.linkError.set(fragment.has('error') || new URLSearchParams(location.search).has('error'));
    this.confirmed.set(
      fragment.get('type') === 'signup' && fragment.has('access_token') && !this.linkError(),
    );
    this.deliveryFailed.set(history.state?.emailSent === false);
    if (location.hash || location.search)
      history.replaceState(history.state, '', location.pathname);
  }

  resend(): void {
    if (this.email.invalid || this.loading()) return;
    this.loading.set(true);
    this.feedback.set('');
    this.auth
      .resendConfirmation(this.email.value.trim())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: () =>
          this.feedback.set('Se houver uma confirmação pendente, você receberá um novo link.'),
        error: () =>
          this.feedback.set('Não foi possível reenviar agora. Tente novamente em instantes.'),
      });
  }
}
