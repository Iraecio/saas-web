import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type UiBadgeTone = 'neutral' | 'brand' | 'success' | 'info' | 'warning' | 'danger';

/** Rótulo curto sobre as classes .badge-*. Para status com ícone use <ui-status>. */
@Component({
  selector: 'ui-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'classes()' },
  template: '<ng-content />',
})
export class UiBadgeComponent {
  readonly tone = input<UiBadgeTone>('neutral');
  protected readonly classes = computed(() =>
    this.tone() === 'neutral' ? 'badge' : `badge badge-${this.tone()}`,
  );
}
