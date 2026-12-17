import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Marca de conclusão: o círculo e o check se desenham uma única vez (traço, não
 * escala), para momentos raros como e-mail enviado ou senha redefinida.
 * Com movimento reduzido aparece pronta.
 */
@Component({
  selector: 'ui-success-mark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'success-mark', 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 52 52" fill="none">
      <circle class="success-mark__ring" cx="26" cy="26" r="23" pathLength="1" />
      <path class="success-mark__check" d="M16 27.5 23 34l13.5-15" pathLength="1" />
    </svg>
  `,
  styles: `
    :host {
      display: grid;
      width: 3.5rem;
      height: 3.5rem;
      place-items: center;
      border-radius: 999px;
      background: color-mix(in srgb, var(--ui-success) 10%, var(--ui-surface));
      color: var(--ui-success);
    }

    svg {
      width: 2.75rem;
      height: 2.75rem;
      stroke: currentColor;
      stroke-width: 2.5;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .success-mark__ring {
      opacity: 0.35;
    }

    @media (prefers-reduced-motion: no-preference) {
      .success-mark__ring,
      .success-mark__check {
        stroke-dasharray: 1;
        stroke-dashoffset: 1;
        animation: success-draw 520ms var(--ui-ease-out) forwards;
      }

      .success-mark__check {
        animation-delay: 220ms;
      }
    }

    @keyframes success-draw {
      to {
        stroke-dashoffset: 0;
      }
    }
  `,
})
export class UiSuccessMarkComponent {}
