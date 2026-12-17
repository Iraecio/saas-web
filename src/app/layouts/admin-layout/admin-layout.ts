import { AccessPolicyService } from '../../core/services/access-policy';
import { ApiService } from '../../core/services/api';
import { ImpersonationService } from '../../core/services/impersonation';
import { finalize } from 'rxjs';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AppStateService } from '../../core/services/app-state';
import { SidebarComponent } from '../../shared/components/sidebar/sidebar';
import { HeaderComponent } from '../../shared/components/header/header';
import { ImpersonationBannerComponent } from '../../shared/components/impersonation-banner/impersonation-banner';

@Component({
  selector: 'app-admin-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, SidebarComponent, HeaderComponent, ImpersonationBannerComponent],
  template: `
    <div class="flex h-dvh overflow-hidden bg-canvas text-foreground">
      <app-sidebar [open]="appState.sidebarOpen()" />

      <div class="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <app-header (toggleSidebar)="appState.toggleSidebar()" />
        <app-impersonation-banner />

        <main class="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          @if (policy.unavailable()) {
            <div role="alert" class="m-4 rounded-lg border border-current/20 p-4">
              Não foi possível consultar suas pendências.
              <button class="btn-secondary" (click)="policy.refresh.next()">
                Tentar novamente
              </button>
            </div>
          } @else if (policy.pending().includes('email')) {
            <section
              role="alert"
              class="m-4 space-y-2 rounded-xl border border-brand/40 bg-brand/5 p-4"
            >
              <h2 class="font-bold">Confirme seu e-mail</h2>
              <p class="text-sm">
                Abra o link enviado para {{ appState.user()?.email }} para liberar as ações
                pendentes. Confira também a pasta de spam.
              </p>
              @if (!inspection.active()) {
                <div class="flex flex-wrap gap-2">
                  <button
                    type="button"
                    class="btn-primary"
                    [disabled]="sending()"
                    (click)="resend()"
                  >
                    {{ sending() ? 'Enviando…' : 'Reenviar link' }}
                  </button>
                  <button type="button" class="btn-secondary" (click)="policy.refresh.next()">
                    Já confirmei
                  </button>
                </div>
                <p role="status" class="text-sm">{{ feedback() }}</p>
              }
            </section>
          }
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class AdminLayoutComponent {
  protected readonly appState = inject(AppStateService);
  protected readonly policy = inject(AccessPolicyService);
  protected readonly inspection = inject(ImpersonationService);
  private readonly api = inject(ApiService);
  readonly sending = signal(false);
  readonly feedback = signal('');

  resend() {
    const email = this.appState.user()?.email;
    if (!email || this.sending() || this.inspection.active()) return;
    this.sending.set(true);
    this.feedback.set('');
    this.api
      .post<void>('/auth/resend-my-confirmation', {})
      .pipe(finalize(() => this.sending.set(false)))
      .subscribe({
        next: () => this.feedback.set('Solicitação recebida. Confira sua caixa de entrada.'),
        error: () =>
          this.feedback.set('Não foi possível reenviar agora. Tente novamente em instantes.'),
      });
  }
}
