import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { OrderStatusHistoryEntry } from '../../../../core/models/order.model';
import { ORDER_STATUS_LABELS } from '../../order-status.util';

@Component({
  selector: 'app-order-timeline',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe],
  template: `
    @if (entries().length === 0) {
      <p class="text-sm text-muted">Sem histórico.</p>
    } @else {
      <ol class="space-y-3 border-l border-border pl-4">
        @for (e of entries(); track $index) {
          <li class="relative">
            <span class="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-brand"></span>
            <div class="flex items-center justify-between">
              <span class="text-sm font-medium text-foreground">
                {{ statusLabel(e.toStatus) }}
              </span>
              <span class="text-xs text-muted">{{ e.createdAt | date: 'short' }}</span>
            </div>
            <p class="text-xs text-muted">
              {{ e.fromStatus ? statusLabel(e.fromStatus) + ' → ' : '' }}por {{ e.actorRole }}
            </p>
            @if (e.notes) {
              <p class="mt-1 text-sm text-muted">{{ e.notes }}</p>
            }
          </li>
        }
      </ol>
    }
  `,
})
export class OrderTimelineComponent {
  readonly entries = input.required<OrderStatusHistoryEntry[]>();

  statusLabel(status: string): string {
    return ORDER_STATUS_LABELS[status as keyof typeof ORDER_STATUS_LABELS] ?? status;
  }
}
