import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, PLATFORM_ID, inject } from '@angular/core';
import {
  LucideCircleCheck,
  LucideCircleX,
  LucideDynamicIcon,
  LucideInfo,
  LucideTriangleAlert,
  LucideX,
} from '@lucide/angular';
import { NotificationKind, NotificationService } from '../../../core/services/notification';

const ICONS = {
  success: LucideCircleCheck,
  error: LucideCircleX,
  warning: LucideTriangleAlert,
  info: LucideInfo,
} as const;

const LABELS: Record<NotificationKind, string> = {
  success: 'Sucesso',
  error: 'Erro',
  warning: 'Atenção',
  info: 'Informação',
};

/**
 * Saída única das mensagens do NotificationService (Sonner como referência).
 * Entra pela borda inferior e sai pelo mesmo caminho; o prazo pausa com ponteiro,
 * foco ou aba oculta. Erros usam role="alert"; o resto é anunciado de forma educada.
 */
@Component({
  selector: 'ui-toaster',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideDynamicIcon],
  template: `
    <section
      class="toaster"
      aria-label="Notificações"
      (pointerenter)="notifications.pauseAll()"
      (pointerleave)="notifications.resumeAll()"
      (focusin)="notifications.pauseAll()"
      (focusout)="notifications.resumeAll()"
    >
      <ol aria-live="polite" aria-relevant="additions text">
        @for (item of notifications.notifications(); track item.id) {
          <li class="toast-row" animate.leave="toast-row--leaving">
            <div class="toast-slot">
              <div
                class="toast"
                [attr.data-kind]="item.kind"
                [attr.role]="item.kind === 'error' ? 'alert' : null"
              >
                <svg [lucideIcon]="icons[item.kind]" class="toast__icon" aria-hidden="true"></svg>
                <p class="toast__message">
                  <span class="sr-only">{{ labels[item.kind] }}: </span>{{ item.message }}
                </p>
                <button
                  type="button"
                  class="toast__close"
                  aria-label="Fechar notificação"
                  (click)="notifications.dismiss(item.id)"
                >
                  <svg [lucideIcon]="closeIcon" class="size-4" aria-hidden="true"></svg>
                </button>
              </div>
            </div>
          </li>
        }
      </ol>
    </section>
  `,
  styles: `
    .toaster {
      position: fixed;
      z-index: 70;
      inset-inline: 0.75rem;
      bottom: calc(0.75rem + env(safe-area-inset-bottom, 0px));
      pointer-events: none;
    }

    @media (width >= 40rem) {
      .toaster {
        inset-inline: auto 1.25rem;
        bottom: calc(1.25rem + env(safe-area-inset-bottom, 0px));
        width: 24rem;
      }
    }

    ol {
      display: flex;
      flex-direction: column;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    /* A linha colapsa junto com a saída: os vizinhos fecham o vão enquanto ela some. */
    .toast-row {
      display: grid;
      grid-template-rows: 1fr;
      transition:
        grid-template-rows 200ms var(--ui-ease-out),
        opacity 200ms var(--ui-ease-out);
    }

    .toast-slot {
      min-height: 0;
    }

    .toast-slot > .toast {
      margin-top: 0.5rem;
    }

    .toast-row--leaving {
      grid-template-rows: 0fr;
      opacity: 0;
    }

    .toast-row--leaving > .toast-slot {
      overflow: hidden;
    }

    .toast {
      display: flex;
      align-items: flex-start;
      gap: 0.75rem;
      overflow: hidden;
      padding: 0.75rem 0.5rem 0.75rem 0.875rem;
      border-radius: var(--ui-radius-lg);
      background: var(--ui-surface);
      color: var(--ui-foreground);
      box-shadow: var(--ui-shadow-popover);
      pointer-events: auto;
      transition:
        opacity var(--ui-dur-toast) ease,
        transform var(--ui-dur-toast) ease;

      @starting-style {
        opacity: 0;
      }
    }

    @media (prefers-reduced-motion: no-preference) {
      .toast {
        @starting-style {
          transform: translateY(100%);
        }
      }

      .toast-row--leaving .toast {
        transform: translateY(40%);
      }
    }

    .toast__icon {
      flex-shrink: 0;
      width: 1.25rem;
      height: 1.25rem;
      margin-top: 0.0625rem;
    }

    .toast[data-kind='success'] .toast__icon {
      color: var(--ui-success);
    }
    .toast[data-kind='error'] .toast__icon {
      color: var(--ui-danger);
    }
    .toast[data-kind='warning'] .toast__icon {
      color: var(--ui-warning);
    }
    .toast[data-kind='info'] .toast__icon {
      color: var(--ui-info);
    }

    .toast__message {
      flex: 1;
      min-width: 0;
      margin: 0;
      padding-top: 0.0625rem;
      font-size: 0.875rem;
      line-height: 1.375rem;
      overflow-wrap: anywhere;
    }

    .toast__close {
      display: inline-grid;
      flex-shrink: 0;
      place-items: center;
      width: 2rem;
      height: 2rem;
      margin-top: -0.25rem;
      border-radius: var(--ui-radius-md);
      color: var(--ui-muted);
      transition:
        background-color var(--ui-dur-hover) ease,
        color var(--ui-dur-hover) ease;
    }

    @media (hover: hover) and (pointer: fine) {
      .toast__close:hover {
        background: var(--ui-surface-subtle);
        color: var(--ui-foreground);
      }
    }
  `,
})
export class ToasterComponent {
  protected readonly notifications = inject(NotificationService);
  protected readonly icons = ICONS;
  protected readonly labels = LABELS;
  protected readonly closeIcon = LucideX;

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    const document = inject(DOCUMENT);
    const onVisibility = () =>
      document.hidden ? this.notifications.pauseAll() : this.notifications.resumeAll();
    document.addEventListener('visibilitychange', onVisibility);
    inject(DestroyRef).onDestroy(() =>
      document.removeEventListener('visibilitychange', onVisibility),
    );
  }
}
