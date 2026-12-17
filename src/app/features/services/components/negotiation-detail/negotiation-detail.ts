import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { UiModalComponent } from '../../../../shared/ui/dialog/dialog';
import { ServiceNegotiationDetail } from '../../../../core/models/service-negotiation.model';
import {
  canManagerDecide,
  formatMoney,
  NEGOTIATION_STATUS_LABEL,
} from '../../services/service-negotiation.presentation';

export interface CounterDecision {
  proposedPriceCents: number;
  notes?: string;
}

@Component({
  selector: 'app-negotiation-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, UiModalComponent],
  template: `
    <ui-modal
      [open]="true"
      [title]="detail().professional.name"
      [description]="'Renegociação de valor · ' + detail().service.name"
      size="sheet"
      (closed)="close.emit()"
    >
      <section class="grid grid-cols-2 gap-3 rounded-md bg-surface-subtle p-4">
        <div>
          <p class="text-xs text-muted">Valor vigente</p>
          <p class="mt-1 font-mono text-lg font-semibold tabular-nums text-foreground">
            {{ money(detail().currentPriceCents) }}
          </p>
        </div>
        <div>
          <p class="text-xs text-muted">Valor proposto</p>
          <p class="mt-1 font-mono text-lg font-semibold tabular-nums text-foreground">
            {{ money(detail().proposedPriceCents) }}
          </p>
        </div>
      </section>

      @if (detail().notes) {
        <section class="mt-5 rounded-md bg-brand-subtle p-4">
          <p class="text-xs font-semibold text-brand">Justificativa</p>
          <p class="mt-2 text-sm leading-6 text-foreground">{{ detail().notes }}</p>
        </section>
      }

      <section class="mt-7">
        <h3 class="text-sm font-semibold text-foreground">Histórico da conversa</h3>
        <ol class="mt-4 space-y-0">
          @for (step of detail().timeline; track step.id; let last = $last) {
            <li class="relative grid grid-cols-[1.25rem_1fr] gap-3 pb-5">
              @if (!last) {
                <span class="absolute bottom-0 left-[0.35rem] top-3 w-px bg-border"></span>
              }
              <span class="relative mt-1.5 size-3 rounded-full bg-brand ring-4 ring-surface"></span>
              <div>
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <p class="text-sm font-semibold text-foreground">
                    {{
                      step.initiator === 'PROFESSIONAL'
                        ? 'Proposta do profissional'
                        : 'Proposta da gestão'
                    }}
                  </p>
                  <span class="text-xs text-muted">{{
                    step.createdAt | date: 'dd/MM/yyyy HH:mm'
                  }}</span>
                </div>
                <p class="mt-1 font-mono text-sm tabular-nums text-foreground">
                  {{ money(step.previousPriceCents) }}
                  <span aria-hidden="true">→</span><span class="sr-only">para</span>
                  {{ money(step.proposedPriceCents) }}
                </p>
                <p class="mt-1 text-xs text-muted">{{ status[step.status] }}</p>
                @if (step.notes) {
                  <p class="mt-2 text-sm leading-5 text-muted">{{ step.notes }}</p>
                }
              </div>
            </li>
          }
        </ol>
      </section>

      @if (!canDecide()) {
        <div class="alert alert-info mt-5" role="status">
          @if (detail().nextActor === 'PROFESSIONAL') {
            A contraproposta está aguardando a resposta do profissional.
          } @else {
            Esta negociação foi finalizada e permanece disponível para consulta.
          }
        </div>
      }

      @if (mode() === 'reject') {
        <label class="form-label mt-6" for="negotiation-reject">Motivo da negativa</label>
        <textarea
          id="negotiation-reject"
          class="form-input min-h-24"
          [value]="notes()"
          (input)="notes.set($any($event.target).value)"
          placeholder="Explique a decisão ao profissional"
        ></textarea>
      }
      @if (mode() === 'counter') {
        <div class="mt-6 space-y-4">
          <div>
            <label class="form-label" for="negotiation-counter">Sua contraproposta (R$)</label>
            <input
              id="negotiation-counter"
              class="form-input"
              type="number"
              min="0.01"
              step="0.01"
              [value]="counterValue()"
              (input)="counterValue.set($any($event.target).value)"
            />
          </div>
          <div>
            <label class="form-label" for="negotiation-notes">Observação (opcional)</label>
            <textarea
              id="negotiation-notes"
              class="form-input min-h-20"
              [value]="notes()"
              (input)="notes.set($any($event.target).value)"
            ></textarea>
          </div>
        </div>
      }

      @if (canDecide()) {
        <footer uiModalFooter class="ui-dialog__footer block">
          @if (mode() === 'default') {
            <div class="grid grid-cols-3 gap-2">
              <button type="button" class="btn-primary" [disabled]="busy()" (click)="accept.emit()">
                Aprovar
              </button>
              <button
                type="button"
                class="btn-secondary"
                [disabled]="busy()"
                (click)="startMode('counter')"
              >
                Contrapor
              </button>
              <button
                type="button"
                class="btn-secondary text-danger"
                [disabled]="busy()"
                (click)="startMode('reject')"
              >
                Negar
              </button>
            </div>
          } @else {
            <div class="flex justify-end gap-2">
              <button
                type="button"
                class="btn-secondary"
                [disabled]="busy()"
                (click)="startMode('default')"
              >
                Cancelar
              </button>
              @if (mode() === 'reject') {
                <button
                  type="button"
                  class="btn-danger"
                  [disabled]="busy() || notes().trim().length < 3"
                  (click)="reject.emit(notes().trim())"
                >
                  Confirmar negativa
                </button>
              } @else {
                <button
                  type="button"
                  class="btn-primary"
                  [disabled]="busy() || counterCents() < 1"
                  (click)="submitCounter()"
                >
                  Enviar contraproposta
                </button>
              }
            </div>
          }
        </footer>
      }
    </ui-modal>
  `,
})
export class NegotiationDetailComponent {
  readonly detail = input.required<ServiceNegotiationDetail>();
  readonly busy = input(false);
  readonly close = output<void>();
  readonly accept = output<void>();
  readonly reject = output<string>();
  readonly counter = output<CounterDecision>();
  readonly mode = signal<'default' | 'reject' | 'counter'>('default');
  readonly notes = signal('');
  readonly counterValue = signal('');
  readonly counterCents = computed(() => Math.round(Number(this.counterValue()) * 100) || 0);
  readonly canDecide = computed(() => canManagerDecide(this.detail()));
  readonly money = formatMoney;
  readonly status = NEGOTIATION_STATUS_LABEL;

  startMode(mode: 'default' | 'reject' | 'counter'): void {
    this.mode.set(mode);
    this.notes.set('');
    if (mode === 'counter')
      this.counterValue.set((this.detail().proposedPriceCents / 100).toFixed(2));
  }

  submitCounter(): void {
    this.counter.emit({
      proposedPriceCents: this.counterCents(),
      notes: this.notes().trim() || undefined,
    });
  }
}
