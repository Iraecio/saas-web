import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Assinatura de carregamento: as três barras do símbolo 123VOZ oscilando como um
 * medidor de nível. Só para carregamentos de página ou seção; botões usam spinner.
 */
@Component({
  selector: 'ui-loader',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'status',
    class: 'ui-loader',
    '[attr.aria-label]': 'label()',
    '[class.ui-loader--sm]': "size() === 'sm'",
  },
  template: `<span></span><span></span><span></span>`,
  styles: `
    :host {
      display: inline-flex;
      align-items: flex-end;
      gap: 3px;
      height: 1.25rem;
      color: var(--ui-primary);
    }

    :host(.ui-loader--sm) {
      gap: 2px;
      height: 0.875rem;
    }

    span {
      width: 4px;
      height: 100%;
      border-radius: 999px;
      background: currentColor;
      transform-origin: bottom;
      animation: level 900ms ease-in-out infinite;
    }

    :host(.ui-loader--sm) span {
      width: 3px;
    }

    span:nth-child(1) {
      animation-delay: -600ms;
    }
    span:nth-child(2) {
      animation-delay: -300ms;
    }

    @keyframes level {
      0%,
      100% {
        transform: scaleY(0.35);
      }
      50% {
        transform: scaleY(1);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      span {
        animation: fade 1.4s ease-in-out infinite !important;
        transform: scaleY(0.7);
      }

      @keyframes fade {
        50% {
          opacity: 0.35;
        }
      }
    }
  `,
})
export class UiLoaderComponent {
  readonly label = input('Carregando');
  readonly size = input<'sm' | 'md'>('md');
}
