import { AccessPolicyService } from '../../core/services/access-policy';
import { ApiService } from '../../core/services/api';
import { ImpersonationService } from '../../core/services/impersonation';
import { finalize } from 'rxjs';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterOutlet } from '@angular/router';
import { LucideDynamicIcon, LucideX } from '@lucide/angular';
import { AppStateService } from '../../core/services/app-state';
import { SidebarComponent } from '../../shared/components/sidebar/sidebar';
import { HeaderComponent } from '../../shared/components/header/header';
import { ImpersonationBannerComponent } from '../../shared/components/impersonation-banner/impersonation-banner';

@Component({
  selector: 'app-admin-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    LucideDynamicIcon,
    RouterOutlet,
    SidebarComponent,
    HeaderComponent,
    ImpersonationBannerComponent,
  ],
  template: `
    <a href="#main-content" class="skip-link" (click)="skipToContent($event)"
      >Pular para o conteúdo</a
    >
    <div class="flex h-dvh overflow-hidden bg-canvas text-foreground">
      @if (narrow()?.matches) {
        <dialog
          #drawer
          id="mobile-navigation"
          aria-label="Navegação principal"
          class="mobile-drawer"
          (click)="closeOutside($event, drawer)"
        >
          <button
            type="button"
            aria-label="Fechar menu"
            autofocus
            class="mobile-drawer__close"
            (click)="drawer.close()"
          >
            <svg [lucideIcon]="closeIcon" class="size-5" aria-hidden="true"></svg>
          </button>
          <app-sidebar (navigate)="drawer.close()" />
        </dialog>
      } @else {
        <app-sidebar [open]="appState.sidebarOpen()" />
      }

      <div class="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <app-header (toggleSidebar)="toggleNavigation()" />
        <app-impersonation-banner />

        <main
          #main
          id="main-content"
          tabindex="-1"
          class="panel-content min-h-0 flex-1 overflow-y-auto overscroll-contain outline-none"
        >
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
  protected readonly narrow = toSignal(
    inject(BreakpointObserver).observe('(max-width: 74.999rem)'),
  );
  private readonly drawer = viewChild<ElementRef<HTMLDialogElement>>('drawer');
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');
  protected readonly closeIcon = LucideX;

  /** Com <base href="/">, um href="#id" navegaria para a raiz: o foco é movido à mão. */
  protected skipToContent(event: Event) {
    event.preventDefault();
    this.main().nativeElement.focus();
  }

  protected toggleNavigation() {
    const drawer = this.drawer()?.nativeElement;
    if (drawer) drawer.showModal();
    else this.appState.toggleSidebar();
  }

  protected closeOutside(event: MouseEvent, drawer: HTMLDialogElement) {
    if (event.target === drawer && event.clientX >= drawer.getBoundingClientRect().right) {
      drawer.close();
    }
  }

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
