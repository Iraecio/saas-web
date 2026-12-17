import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Cabeçalho padrão de página operacional: sobretítulo opcional, título (h1),
 * descrição curta e ações à direita (empilham no mobile).
 */
@Component({
  selector: 'ui-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between' },
  template: `
    <div class="min-w-0">
      @if (eyebrow()) {
        <p class="eyebrow">{{ eyebrow() }}</p>
      }
      <h1 class="text-2xl sm:text-[28px]" [class.mt-1.5]="eyebrow()">{{ title() }}</h1>
      @if (description()) {
        <p class="mt-1.5 max-w-2xl text-sm text-muted">{{ description() }}</p>
      }
    </div>
    <div class="flex flex-wrap items-center gap-2 empty:hidden">
      <ng-content select="[uiPageActions]" />
    </div>
  `,
})
export class UiPageHeaderComponent {
  readonly title = input.required<string>();
  readonly eyebrow = input<string>();
  readonly description = input<string>();
}
