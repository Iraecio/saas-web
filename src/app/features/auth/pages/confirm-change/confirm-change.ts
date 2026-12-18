import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ApiService } from '../../../../core/services/api';
import { BrandMarkComponent } from '../../../../shared/components/brand-mark/brand-mark';

@Component({
  imports: [RouterLink, BrandMarkComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="auth-page">
    <section class="auth-card max-w-md">
      <div class="auth-brand"><app-brand-mark [prominent]="true" /></div>
      <div class="space-y-5 p-6 sm:p-8">
        <h1 class="text-2xl">Troca de e-mail</h1>
        @if (message()) {
          <p role="status">{{ message() }}</p>
        }
        @if (token) {
          <p class="text-sm text-muted">
            Confirme somente se você solicitou a troca e controla o novo endereço indicado na
            mensagem. O suporte nunca precisa deste link.
          </p>
          <button class="btn-primary w-full" type="button" [disabled]="busy()" (click)="confirm()">
            {{ busy() ? 'Confirmando…' : 'Confirmar este endereço' }}
          </button>
        }
        <a routerLink="/auth/login" class="btn-secondary w-full">Ir para o login</a>
      </div>
    </section>
  </div>`,
})
export class ConfirmChangePage {
  private api = inject(ApiService);
  private destroy = inject(DestroyRef);
  protected token = '';
  readonly busy = signal(false);
  readonly message = signal('');
  constructor() {
    const view = inject(DOCUMENT).defaultView;
    if (!view || !isPlatformBrowser(inject(PLATFORM_ID))) return;
    const token = view.location.hash.slice(1);
    view.history.replaceState(view.history.state, '', view.location.pathname);
    if (/^[a-f0-9]{64}$/.test(token)) this.token = token;
    else this.message.set('Link inválido. Abra a mensagem original ou procure o suporte.');
  }
  confirm() {
    if (!this.token || this.busy()) return;
    this.busy.set(true);
    this.api
      .post<{ state: string }>('/network-email/confirm', { token: this.token })
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: ({ state }) => {
          this.token = '';
          this.message.set(
            state === 'WAITING'
              ? 'Endereço confirmado. Ainda falta a outra confirmação ou a verificação da plataforma. Seu login continua o mesmo.'
              : 'Troca concluída. Entre com seu novo e-mail.',
          );
        },
        error: (e: Error) => {
          this.message.set(e.message || 'Não foi possível confirmar. Procure o suporte.');
        },
      });
  }
}
