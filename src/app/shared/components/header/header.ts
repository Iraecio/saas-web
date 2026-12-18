import { DatePipe, DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  computed,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import {
  CdkConnectedOverlay,
  CdkOverlayOrigin,
  type ConnectedPosition,
} from '@angular/cdk/overlay';
import { Router, RouterLink } from '@angular/router';
import {
  LucideBell,
  LucideChevronDown,
  LucideCircleDollarSign,
  LucideDynamicIcon,
  LucideLogOut,
  LucideMenu,
  LucideMoon,
  LucideSettings,
  LucideSun,
  LucideWalletCards,
} from '@lucide/angular';
import { WalletNotification } from '../../../core/models/wallet.model';
import { roleLabel } from '../../../core/models/user-role-presentation';
import { AppStateService } from '../../../core/services/app-state';
import { AuthService } from '../../../core/services/auth';
import { WalletService } from '../../../features/wallet/services/wallet';

const BELOW_END: ConnectedPosition[] = [
  { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 8 },
  { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom', offsetY: -8 },
];

@Component({
  selector: 'app-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    DecimalPipe,
    LucideDynamicIcon,
    RouterLink,
    CdkMenu,
    CdkMenuItem,
    CdkMenuTrigger,
    CdkConnectedOverlay,
    CdkOverlayOrigin,
  ],
  template: `
    <header class="app-header">
      <button
        type="button"
        class="header-btn"
        (click)="toggleSidebar.emit()"
        aria-label="Alternar menu de navegação"
      >
        <svg [lucideIcon]="icons.menu" class="size-5" aria-hidden="true"></svg>
      </button>

      <div class="flex min-w-0 items-center gap-1 sm:gap-2">
        @if (isClient()) {
          <a
            routerLink="/admin/wallet"
            class="header-btn header-btn--pill"
            [attr.aria-busy]="loadingWallet() || null"
          >
            <svg [lucideIcon]="icons.credits" class="size-5" aria-hidden="true"></svg>
            @if (loadingWallet()) {
              <span class="h-4 w-8 animate-pulse rounded-sm bg-white/15"></span>
              <span class="sr-only">Minha carteira</span>
            } @else {
              @if (networkCredits() !== undefined) {
                <span
                  class="truncate font-semibold tabular-nums"
                  [attr.aria-label]="
                    availableCredits() + ' globais e ' + networkCredits() + ' particulares'
                  "
                >
                  {{ availableCredits() | number }} <span class="text-xs">G</span> ·
                  {{ networkCredits() | number }} <span class="text-xs">P</span>
                </span>
              } @else {
                <span class="truncate font-semibold tabular-nums">{{
                  availableCredits() | number: '1.0-0'
                }}</span>
                <span class="sr-only text-white/65 sm:not-sr-only">créditos</span>
              }
              <span class="sr-only">, minha carteira</span>
            }
          </a>

          <button
            type="button"
            class="header-btn relative"
            cdkOverlayOrigin
            #notificationsOrigin="cdkOverlayOrigin"
            #notificationsTrigger
            (click)="notificationsOpen.set(!notificationsOpen())"
            [attr.aria-expanded]="notificationsOpen()"
            aria-haspopup="dialog"
            [attr.aria-label]="
              notifications().length
                ? 'Notificações: ' + notifications().length + ' novas'
                : 'Notificações'
            "
          >
            <svg [lucideIcon]="icons.bell" class="size-5" aria-hidden="true"></svg>
            @if (notifications().length) {
              <span class="signal-count" aria-hidden="true">
                {{ notifications().length > 9 ? '9+' : notifications().length }}
              </span>
            }
          </button>

          <ng-template
            cdkConnectedOverlay
            [cdkConnectedOverlayOrigin]="notificationsOrigin"
            [cdkConnectedOverlayOpen]="notificationsOpen()"
            [cdkConnectedOverlayPositions]="positions"
            [cdkConnectedOverlayViewportMargin]="12"
            cdkConnectedOverlayTransformOriginOn=".ui-popover"
            (overlayOutsideClick)="closeNotifications($event)"
            (overlayKeydown)="onNotificationsKeydown($event)"
            (detach)="notificationsOpen.set(false)"
          >
            <section
              class="ui-popover flex max-h-[min(28rem,calc(100dvh-6rem))] w-[min(22rem,calc(100vw-1.5rem))] flex-col"
              role="dialog"
              aria-label="Notificações"
            >
              <header class="border-b border-border px-4 py-3">
                <h2 class="text-sm">Notificações</h2>
              </header>
              <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                @if (loadingNotifications()) {
                  <p class="px-4 py-8 text-center text-sm text-muted">Carregando notificações…</p>
                } @else if (!notifications().length) {
                  <p class="px-4 py-8 text-center text-sm text-muted">
                    Nenhuma notificação no momento.
                  </p>
                } @else {
                  <ul>
                    @for (
                      notification of notifications();
                      track notification.type + notification.createdAt
                    ) {
                      <li class="border-b border-border px-4 py-3 last:border-0">
                        <p class="text-sm">{{ notification.message }}</p>
                        <p class="mt-1 text-xs text-muted tabular-nums">
                          {{ notification.createdAt | date: 'dd/MM/yyyy HH:mm' }}
                        </p>
                      </li>
                    }
                  </ul>
                }
              </div>
              <a
                routerLink="/admin/wallet"
                class="block border-t border-border px-4 py-3 text-center text-sm font-medium text-brand hover:bg-surface-subtle"
                (click)="notificationsOpen.set(false)"
              >
                Ver minha carteira
              </a>
            </section>
          </ng-template>
        }

        <button
          type="button"
          class="header-btn"
          (click)="appState.toggleTheme()"
          [attr.aria-label]="appState.theme() === 'dark' ? 'Usar tema claro' : 'Usar tema escuro'"
        >
          <svg
            [lucideIcon]="appState.theme() === 'dark' ? icons.sun : icons.moon"
            class="size-5"
            aria-hidden="true"
          ></svg>
        </button>

        @if (appState.user(); as user) {
          <div class="ml-1 h-8 w-px bg-white/15 sm:ml-2" aria-hidden="true"></div>
          <button
            type="button"
            class="header-btn header-btn--user"
            [cdkMenuTriggerFor]="userMenu"
            [cdkMenuPosition]="positions"
            cdkMenuTriggerTransformOriginOn=".ui-menu"
          >
            <span class="sr-only min-w-0 text-right sm:not-sr-only sm:block">
              <span class="block max-w-44 truncate text-sm font-medium text-white">
                {{ user.name || user.email }}
              </span>
              @if (roleText()) {
                <span class="block text-xs text-white/60">{{ roleText() }}</span>
              }
            </span>
            <span
              class="grid size-9 shrink-0 place-items-center rounded-md bg-white/12 text-sm font-semibold text-white ring-1 ring-white/15 ring-inset"
              aria-hidden="true"
            >
              {{ (user.name || user.email)[0].toUpperCase() }}
            </span>
            <svg
              [lucideIcon]="icons.chevron"
              class="hidden size-4 text-white/60 sm:block"
              aria-hidden="true"
            ></svg>
          </button>

          <ng-template #userMenu>
            <div class="ui-menu" cdkMenu>
              <div class="px-3 pt-2 pb-2.5 sm:hidden">
                <p class="truncate text-sm font-medium">{{ user.name || user.email }}</p>
                @if (roleText()) {
                  <p class="text-xs text-muted">{{ roleText() }}</p>
                }
              </div>
              <div class="ui-menu__separator sm:hidden" role="separator"></div>
              @if (!appState.isProfessionalApplicant()) {
                <a routerLink="/admin/settings" class="ui-menu__item" cdkMenuItem>
                  <svg [lucideIcon]="icons.settings" aria-hidden="true"></svg>
                  Configurações
                </a>
                <a routerLink="/admin/wallet" class="ui-menu__item" cdkMenuItem>
                  <svg [lucideIcon]="icons.wallet" aria-hidden="true"></svg>
                  Minha carteira
                </a>
                <div class="ui-menu__separator" role="separator"></div>
              }
              <button
                type="button"
                class="ui-menu__item ui-menu__item--danger"
                cdkMenuItem
                [cdkMenuItemDisabled]="loggingOut()"
                (cdkMenuItemTriggered)="handleLogout()"
              >
                <svg [lucideIcon]="icons.logout" aria-hidden="true"></svg>
                {{ loggingOut() ? 'Saindo…' : 'Sair' }}
              </button>
            </div>
          </ng-template>
        }
      </div>
    </header>
  `,
  styles: `
    .app-header {
      position: relative;
      z-index: 20;
      display: flex;
      flex-shrink: 0;
      align-items: center;
      justify-content: space-between;
      height: calc(var(--ui-header-height) + env(safe-area-inset-top, 0px));
      padding: env(safe-area-inset-top, 0px) max(0.5rem, env(safe-area-inset-right, 0px)) 0
        max(0.5rem, env(safe-area-inset-left, 0px));
      background: var(--brand-navy);
      color: #fff;
      box-shadow: inset 0 -1px 0 rgb(255 255 255 / 8%);
    }

    @media (width >= 40rem) {
      .app-header {
        padding-inline: 1.5rem;
      }
    }

    .header-btn {
      display: inline-flex;
      flex-shrink: 0;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      min-width: 2.75rem;
      min-height: 2.75rem;
      border-radius: var(--ui-radius-md);
      color: rgb(255 255 255 / 85%);
      font-size: 0.875rem;
      transition:
        background-color var(--ui-dur-hover) ease,
        color var(--ui-dur-hover) ease,
        transform var(--ui-dur-press) var(--ui-ease-out);
      --ui-focus: var(--brand-cyan);
    }

    .header-btn[aria-expanded='true'] {
      background: rgb(255 255 255 / 12%);
      color: #fff;
    }

    @media (hover: hover) and (pointer: fine) {
      .header-btn:hover {
        background: rgb(255 255 255 / 10%);
        color: #fff;
      }
    }

    @media (prefers-reduced-motion: no-preference) {
      .header-btn:active {
        transform: scale(0.97);
      }
    }

    .header-btn--pill {
      min-width: 0;
      padding-inline: 0.75rem;
      background: rgb(255 255 255 / 9%);
      color: #fff;
    }

    .header-btn--user {
      padding-inline: 0.25rem;
      text-align: left;
    }

    @media (width >= 40rem) {
      .header-btn--user {
        padding-inline: 0.5rem;
      }
    }

    /* Contador de notificações: o "sinal" ciano sobre o marinho */
    .signal-count {
      position: absolute;
      top: 0.375rem;
      right: 0.375rem;
      display: grid;
      min-width: 1rem;
      height: 1rem;
      place-items: center;
      padding-inline: 0.25rem;
      border-radius: 999px;
      background: var(--brand-cyan);
      color: var(--brand-navy);
      font-size: 0.625rem;
      font-weight: 700;
      line-height: 1;
      box-shadow: 0 0 0 2px var(--brand-navy);
    }
  `,
})
export class HeaderComponent implements OnInit {
  protected readonly appState = inject(AppStateService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly walletService = inject(WalletService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly notificationsTrigger =
    viewChild<ElementRef<HTMLButtonElement>>('notificationsTrigger');

  readonly toggleSidebar = output<void>();
  protected readonly positions = BELOW_END;
  protected readonly loggingOut = signal(false);
  protected readonly notificationsOpen = signal(false);
  protected readonly networkCredits = signal<number | undefined>(undefined);
  protected readonly availableCredits = signal(0);
  protected readonly notifications = signal<WalletNotification[]>([]);
  protected readonly loadingWallet = signal(false);
  protected readonly loadingNotifications = signal(false);
  protected readonly roleText = computed(() => {
    const user = this.appState.user();
    if (!user || user.role === 'CLIENT') return '';
    return roleLabel(user.role);
  });

  protected readonly icons = {
    menu: LucideMenu,
    sun: LucideSun,
    moon: LucideMoon,
    bell: LucideBell,
    chevron: LucideChevronDown,
    credits: LucideCircleDollarSign,
    logout: LucideLogOut,
    settings: LucideSettings,
    wallet: LucideWalletCards,
  };

  ngOnInit(): void {
    if (!this.isClient()) return;

    this.loadingWallet.set(true);
    this.walletService
      .getWallet()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (wallet) => {
          this.availableCredits.set(wallet.globalCredits ?? wallet.availableCredits);
          this.networkCredits.set(wallet.networkCredits);
          this.loadingWallet.set(false);
        },
        error: () => this.loadingWallet.set(false),
      });

    this.loadingNotifications.set(true);
    this.walletService
      .getNotifications()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (notifications) => {
          this.notifications.set(notifications);
          this.loadingNotifications.set(false);
        },
        error: () => this.loadingNotifications.set(false),
      });
  }

  protected isClient(): boolean {
    return this.appState.userRole() === 'CLIENT' && !this.appState.isProfessionalApplicant();
  }

  protected closeNotifications(event: MouseEvent): void {
    // O clique no próprio sino já alterna o painel; não feche duas vezes.
    const trigger = this.notificationsTrigger()?.nativeElement;
    if (trigger && event.target instanceof Node && trigger.contains(event.target)) return;
    this.notificationsOpen.set(false);
  }

  protected onNotificationsKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    this.notificationsOpen.set(false);
    this.notificationsTrigger()?.nativeElement.focus();
  }

  protected handleLogout(): void {
    if (this.loggingOut()) return;
    this.loggingOut.set(true);
    this.auth.logout().subscribe({
      next: () => this.finishLogout(),
      error: () => this.finishLogout(),
    });
  }

  private finishLogout(): void {
    this.loggingOut.set(false);
    this.router.navigate(['/auth/login']);
  }
}
