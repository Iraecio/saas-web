import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  LucideCircle,
  LucideCircleCheck,
  LucideCircleX,
  LucideClock,
  LucideDynamicIcon,
  LucideInfo,
  type LucideIconInput,
} from '@lucide/angular';

export type UiTone = 'neutral' | 'brand' | 'success' | 'info' | 'warning' | 'danger';

const DEFAULT_ICON: Record<UiTone, LucideIconInput> = {
  neutral: LucideCircle,
  brand: LucideInfo,
  success: LucideCircleCheck,
  info: LucideInfo,
  warning: LucideClock,
  danger: LucideCircleX,
};

/** Status sempre com ícone + texto + cor; nunca só a cor. */
@Component({
  selector: 'ui-status',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideDynamicIcon],
  host: { '[class]': 'classes()' },
  template: `
    <svg [lucideIcon]="resolvedIcon()" class="size-3.5 shrink-0" aria-hidden="true"></svg>
    <ng-content />
  `,
})
export class UiStatusComponent {
  readonly tone = input<UiTone>('neutral');
  readonly icon = input<LucideIconInput>();

  protected readonly resolvedIcon = computed(() => this.icon() ?? DEFAULT_ICON[this.tone()]);
  protected readonly classes = computed(
    () => `badge whitespace-nowrap ${this.tone() === 'neutral' ? '' : `badge-${this.tone()}`}`,
  );
}
