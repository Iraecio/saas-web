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

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ReactiveFormsModule, BrandMarkComponent],
  template: `
    <main class="auth-page">
      <section class="auth-card max-w-md">
        <div class="auth-brand"><app-brand-mark [prominent]="true" /></div>
        <div class="space-y-5 p-6 sm:p-8">
          <h1 class="text-2xl">Confirme seu e-mail</h1>
          @if (linkError()) {
            <p role="alert">O link é inválido ou expirou. Solicite outro abaixo.</p>
          } @else if (confirmed()) {
            <p role="status">E-mail confirmado. Você já pode entrar.</p>
          } @else if (deliveryFailed()) {
            <p role="alert">
              Sua conta foi criada, mas não foi possível enviar o link. Tente reenviar abaixo.
            </p>
          } @else {
            <p>
              Abra o link que enviamos para confirmar seu e-mail. Confira também a pasta de spam.
            </p>
          }
          @if (!confirmed()) {
            <form class="space-y-3" (ngSubmit)="resend()">
              <div>
                <label for="confirmation-email" class="form-label">E-mail do cadastro</label>
                <input
                  id="confirmation-email"
                  class="form-input"
                  type="email"
                  autocomplete="email"
                  [formControl]="email"
                />
              </div>
              <button class="btn-secondary" type="submit" [disabled]="email.invalid || loading()">
                {{ loading() ? 'Enviando…' : 'Reenviar link' }}
              </button>
              @if (feedback()) {
                <p role="status">{{ feedback() }}</p>
              }
            </form>
          }
          <a routerLink="/auth/login" class="btn-primary">Ir para o login</a>
        </div>
      </section>
    </main>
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
