import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  LucideCircleAlert,
  LucideDynamicIcon,
  LucideInbox,
  type LucideIconInput,
} from '@lucide/angular';
import { UiLoaderComponent } from '../loader/ui-loader';

export type UiStateKind = 'loading' | 'empty' | 'error';

/**
 * Estados de carregamento, vazio e erro de uma seção, no mesmo formato em todas as
 * telas. Ações (tentar de novo, limpar filtros) entram por projeção.
 */
@Component({
  selector: 'ui-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideDynamicIcon, UiLoaderComponent],
  host: {
    class: 'flex flex-col items-center justify-center px-6 py-14 text-center',
    '[attr.role]': "kind() === 'error' ? 'alert' : null",
    '[attr.aria-busy]': "kind() === 'loading' || null",
  },
  template: `
    @if (kind() === 'loading') {
      <ui-loader [label]="title() || 'Carregando'" />
    } @else {
      <span
        class="grid size-11 place-items-center rounded-full"
        [class]="
          kind() === 'error' ? 'bg-danger-subtle text-danger' : 'bg-surface-subtle text-muted'
        "
        aria-hidden="true"
      >
        <svg [lucideIcon]="resolvedIcon()" class="size-5"></svg>
      </span>
    }
    @if (title()) {
      <h2 class="mt-4 text-base">{{ title() }}</h2>
    }
    @if (description()) {
      <p class="mt-1.5 max-w-prose text-sm text-muted">{{ description() }}</p>
    }
    <div class="mt-5 flex flex-wrap justify-center gap-2 empty:hidden">
      <ng-content />
    </div>
  `,
})
export class UiStateComponent {
  readonly kind = input<UiStateKind>('empty');
  readonly title = input<string>();
  readonly description = input<string>();
  readonly icon = input<LucideIconInput>();

  protected readonly resolvedIcon = computed(
    () => this.icon() ?? (this.kind() === 'error' ? LucideCircleAlert : LucideInbox),
  );
}
