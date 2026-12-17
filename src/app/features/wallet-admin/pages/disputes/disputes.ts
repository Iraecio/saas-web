import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe, SlicePipe } from '@angular/common';
import { NotificationService } from '../../../../core/services/notification';
import { WalletAdminService } from '../../services/wallet-admin';
import { Dispute, DisputeStatus } from '../../../../core/models/wallet.model';
import { UiModalComponent } from '../../../../shared/ui/dialog/dialog';
import { UiLoaderComponent } from '../../../../shared/ui/loader/ui-loader';
import { UiPageHeaderComponent } from '../../../../shared/ui/page-header/ui-page-header';
import { UiStateComponent } from '../../../../shared/ui/state/ui-state';
import { UiStatusComponent, UiTone } from '../../../../shared/ui/status/ui-status';

const DISPUTE_LABELS: Record<DisputeStatus, string> = {
  OPENED: 'Aberta',
  INVESTIGATING: 'Em investigação',
  RESOLVED: 'Resolvida',
  CHARGEBACK_FILED: 'Chargeback',
};

const DISPUTE_TONES: Record<DisputeStatus, UiTone> = {
  OPENED: 'danger',
  INVESTIGATING: 'warning',
  RESOLVED: 'success',
  CHARGEBACK_FILED: 'info',
};

@Component({
  selector: 'app-disputes-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    DatePipe,
    SlicePipe,
    UiLoaderComponent,
    UiModalComponent,
    UiPageHeaderComponent,
    UiStateComponent,
    UiStatusComponent,
  ],
  template: `
    <div class="page-root mx-auto max-w-5xl space-y-6 p-6">
      <ui-page-header
        title="Disputas"
        description="Acompanhe e resolva disputas abertas pelos usuários"
      />

      <div class="segmented" role="group" aria-label="Filtrar por status">
        <button
          type="button"
          class="segmented-item"
          [attr.aria-pressed]="statusFilter() === ''"
          (click)="setStatus('')"
        >
          Todas
        </button>
        @for (option of statusOptions; track option.value) {
          <button
            type="button"
            class="segmented-item"
            [attr.aria-pressed]="statusFilter() === option.value"
            (click)="setStatus(option.value)"
          >
            {{ option.label }}
          </button>
        }
      </div>

      <ui-modal [open]="editOpen()" title="Atualizar disputa" (closed)="closeEdit()">
        <form
          id="dispute-form"
          [formGroup]="updateForm"
          (ngSubmit)="submitUpdate()"
          class="space-y-4"
        >
          <div>
            <label for="dispute-status" class="form-label">Status</label>
            <select id="dispute-status" formControlName="status" class="form-input">
              @for (option of statusOptions; track option.value) {
                <option [value]="option.value">{{ option.label }}</option>
              }
            </select>
          </div>
          <div>
            <label for="dispute-notes" class="form-label">Notas de investigação</label>
            <textarea
              id="dispute-notes"
              formControlName="investigationNotes"
              rows="3"
              class="form-input"
              placeholder="O que foi verificado até agora"
            ></textarea>
          </div>
          <div>
            <label for="dispute-resolution" class="form-label">Resolução</label>
            <textarea
              id="dispute-resolution"
              formControlName="resolution"
              rows="2"
              class="form-input"
              placeholder="Como a disputa foi resolvida, se já foi"
            ></textarea>
          </div>
          @if (updateError()) {
            <p class="alert alert-danger" role="alert">{{ updateError() }}</p>
          }
        </form>
        <footer uiModalFooter class="ui-dialog__footer">
          <button type="button" class="btn-ghost" (click)="closeEdit()">Cancelar</button>
          <button
            type="submit"
            form="dispute-form"
            class="btn-primary"
            [disabled]="updating()"
            [attr.aria-busy]="updating() || null"
          >
            @if (updating()) {
              <ui-loader size="sm" />
              Salvando…
            } @else {
              Salvar
            }
          </button>
        </footer>
      </ui-modal>

      <section class="overflow-hidden rounded-xl border border-border bg-surface">
        @if (loading()) {
          <ui-state kind="loading" title="Carregando disputas" />
        } @else if (failed()) {
          <ui-state kind="error" title="Não foi possível carregar as disputas">
            <button type="button" class="btn-secondary" (click)="loadDisputes()">
              Tentar de novo
            </button>
          </ui-state>
        } @else if (disputes().length === 0) {
          <ui-state
            title="Nenhuma disputa encontrada"
            description="Disputas abertas pelos usuários aparecem aqui."
          />
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead class="bg-surface-subtle">
                <tr>
                  <th scope="col" class="eyebrow px-4 py-3 text-left">Crédito</th>
                  <th scope="col" class="eyebrow px-4 py-3 text-left">Motivo</th>
                  <th scope="col" class="eyebrow px-4 py-3 text-left">Status</th>
                  <th scope="col" class="eyebrow px-4 py-3 text-left">Aberta em</th>
                  <th scope="col" class="px-4 py-3"><span class="sr-only">Ações</span></th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border">
                @for (dispute of disputes(); track dispute.id) {
                  <tr class="hover:bg-surface-subtle">
                    <td class="table-cell font-mono text-xs text-muted" [title]="dispute.creditId">
                      {{ dispute.creditId | slice: 0 : 8 }}…
                    </td>
                    <td class="table-cell max-w-xs truncate" [title]="dispute.reason">
                      {{ dispute.reason }}
                    </td>
                    <td class="table-cell">
                      <ui-status [tone]="statusTone(dispute.status)">{{
                        statusLabel(dispute.status)
                      }}</ui-status>
                    </td>
                    <td class="table-cell text-xs text-muted">
                      {{ dispute.createdAt | date: 'dd/MM/yyyy' }}
                    </td>
                    <td class="table-cell text-right">
                      <button type="button" class="btn-ghost min-h-9" (click)="openEdit(dispute)">
                        Atualizar
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    </div>
  `,
})
export class DisputesAdminPage implements OnInit {
  private readonly walletAdminService = inject(WalletAdminService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly notify = inject(NotificationService);

  readonly disputes = signal<Dispute[]>([]);
  readonly loading = signal(true);
  readonly failed = signal(false);
  readonly statusFilter = signal('');
  readonly editingDispute = signal<Dispute | null>(null);
  readonly editOpen = signal(false);
  protected readonly statusOptions = (Object.keys(DISPUTE_LABELS) as DisputeStatus[]).map(
    (value) => ({
      value,
      label: DISPUTE_LABELS[value],
    }),
  );
  readonly updating = signal(false);
  readonly updateError = signal<string | undefined>(undefined);

  readonly updateForm = this.fb.nonNullable.group({
    status: ['OPENED' as DisputeStatus],
    investigationNotes: [''],
    resolution: [''],
  });

  ngOnInit(): void {
    this.loadDisputes();
  }

  setStatus(status: string): void {
    if (this.statusFilter() === status) return;
    this.statusFilter.set(status);
    this.loadDisputes();
  }

  closeEdit(): void {
    this.editOpen.set(false);
  }

  openEdit(dispute: Dispute): void {
    this.editingDispute.set(dispute);
    this.updateError.set(undefined);
    this.updateForm.patchValue({
      status: dispute.status,
      investigationNotes: dispute.investigationNotes ?? '',
      resolution: dispute.resolution ?? '',
    });
    this.editOpen.set(true);
  }

  submitUpdate(): void {
    const dispute = this.editingDispute();
    if (!dispute || this.updating()) return;
    this.updating.set(true);
    this.updateError.set(undefined);

    const { status, investigationNotes, resolution } = this.updateForm.getRawValue();
    this.walletAdminService
      .updateDispute(dispute.id, {
        status,
        investigationNotes: investigationNotes || undefined,
        resolution: resolution || undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.disputes.update((d) => d.map((x) => (x.id === updated.id ? updated : x)));
          this.updating.set(false);
          this.editOpen.set(false);
          this.notify.success('Disputa atualizada.');
        },
        error: (err: Error) => {
          this.updating.set(false);
          this.updateError.set(err.message ?? 'Erro ao atualizar disputa');
        },
      });
  }

  protected loadDisputes(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.walletAdminService
      .listDisputes({ status: this.statusFilter() || undefined })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (d) => {
          this.disputes.set(d);
          this.loading.set(false);
        },
        error: () => {
          this.failed.set(true);
          this.loading.set(false);
        },
      });
  }

  statusLabel(status: DisputeStatus): string {
    return DISPUTE_LABELS[status] ?? status;
  }

  statusTone(status: DisputeStatus): UiTone {
    return DISPUTE_TONES[status] ?? 'neutral';
  }
}
