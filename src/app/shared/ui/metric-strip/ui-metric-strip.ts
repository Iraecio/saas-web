import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export interface UiMetric {
  label: string;
  value: string | number | null | undefined;
  hint?: string;
  tone?: 'default' | 'success' | 'warning' | 'danger';
}

/**
 * Faixa de métricas numa única superfície com divisórias, no lugar de um card por
 * número. Valores tabulares, sem animação: são dados que o usuário lê.
 */
@Component({
  selector: 'ui-metric-strip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class:
      'grid grid-cols-2 overflow-hidden rounded-lg border border-border bg-surface shadow-card',
    '[style.--cols]': 'metrics().length',
  },
  template: `
    @for (metric of metrics(); track metric.label) {
      <div class="metric">
        <p class="text-xs font-medium text-muted">{{ metric.label }}</p>
        <p
          class="mt-1.5 font-heading text-2xl font-bold tabular-nums tracking-tight"
          [class.text-success]="metric.tone === 'success'"
          [class.text-warning]="metric.tone === 'warning'"
          [class.text-danger]="metric.tone === 'danger'"
        >
          {{ metric.value ?? '—' }}
        </p>
        @if (metric.hint) {
          <p class="mt-0.5 text-xs text-muted">{{ metric.hint }}</p>
        }
      </div>
    }
  `,
  styles: `
    @media (width >= 64rem) {
      :host {
        grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
      }
    }

    .metric {
      padding: 1rem 1.25rem;
      box-shadow:
        inset -1px 0 0 var(--ui-border),
        inset 0 -1px 0 var(--ui-border);
    }
    @media (width < 40rem) {
      :host(.compact-mobile) .metric {
        padding: 1rem 0.625rem;
      }
      :host(.compact-mobile) .font-heading {
        font-size: 1.125rem;
      }
    }
  `,
})
export class UiMetricStripComponent {
  readonly metrics = input.required<UiMetric[]>();
}
