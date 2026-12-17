import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { LucideCheck, LucideDynamicIcon, LucideX } from '@lucide/angular';
import { RoleRequest, RoleRequestStatus } from '../../../../core/models/role-request.model';
import { roleLabel } from '../../../../core/models/user-role-presentation';
import { UserRole } from '../../../../core/models/user.model';
import { NotificationService } from '../../../../core/services/notification';
import { UiModalComponent } from '../../../../shared/ui/dialog/dialog';
import { UiLoaderComponent } from '../../../../shared/ui/loader/ui-loader';
import { UiPageHeaderComponent } from '../../../../shared/ui/page-header/ui-page-header';
import { UiStateComponent } from '../../../../shared/ui/state/ui-state';
import { UiStatusComponent, UiTone } from '../../../../shared/ui/status/ui-status';
import { RoleRequestService } from '../../services/role-request';

@Component({
  selector: 'app-role-requests-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    LucideDynamicIcon,
    UiLoaderComponent,
    UiModalComponent,
    UiPageHeaderComponent,
    UiStateComponent,
    UiStatusComponent,
  ],
  template: `
    <div class="page-root space-y-6 p-6">
      <ui-page-header
        title="Solicitações de papel"
        description="Aprove ou rejeite pedidos de mudança de papel"
      />

      <div class="segmented" role="group" aria-label="Filtrar por status">
        @for (filter of filters; track filter.label) {
          <button
            type="button"
            class="segmented-item"
            [attr.aria-pressed]="status() === filter.value"
            (click)="setStatus(filter.value)"
          >
            {{ filter.label }}
          </button>
        }
      </div>

      <section class="overflow-hidden rounded-xl border border-border bg-surface">
        @if (loading()) {
          <ui-state kind="loading" title="Carregando solicitações" />
        } @else if (failed()) {
          <ui-state
            kind="error"
            title="Não foi possível carregar as solicitações"
            description="Verifique sua conexão e tente de novo."
          >
            <button type="button" class="btn-secondary" (click)="fetch()">Tentar de novo</button>
          </ui-state>
        } @else if (requests().length === 0) {
          <ui-state
            [title]="'Nenhuma solicitação ' + statusFilterLabel()"
            description="Novos pedidos aparecem aqui assim que forem enviados."
          />
        } @else {
          <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-border">
              <thead class="bg-surface-subtle">
                <tr>
                  <th scope="col" class="eyebrow px-4 py-3 text-left">Usuário</th>
                  <th scope="col" class="eyebrow px-4 py-3 text-left">Papel</th>
                  <th scope="col" class="eyebrow px-4 py-3 text-left">Data</th>
                  <th scope="col" class="eyebrow px-4 py-3 text-left">Status</th>
                  <th scope="col" class="px-4 py-3"><span class="sr-only">Ações</span></th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border">
                @for (req of requests(); track req.id) {
                  <tr class="hover:bg-surface-subtle">
                    <td class="table-cell">
                      <p class="font-medium">{{ req.user?.name || req.user?.email }}</p>
                      @if (req.user?.name) {
                        <p class="text-xs text-muted">{{ req.user?.email }}</p>
                      }
                    </td>
                    <td class="table-cell">
                      <span class="badge badge-brand">{{ roleLabel(req.requestedRole) }}</span>
                    </td>
                    <td class="table-cell whitespace-nowrap text-muted">
                      {{ formatDate(req.createdAt) }}
                    </td>
                    <td class="table-cell">
                      <ui-status [tone]="statusTone(req.status)">
                        {{ statusLabel(req.status) }}
                      </ui-status>
                    </td>
                    <td class="table-cell text-right">
                      <button type="button" class="btn-ghost min-h-9" (click)="openDetails(req)">
                        {{ req.status === 'PENDING' ? 'Analisar' : 'Ver detalhes' }}
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>

      <ui-modal
        [open]="detailsOpen()"
        [title]="
          selected() ? 'Solicitação para ' + roleLabel(selected()!.requestedRole) : 'Solicitação'
        "
        size="lg"
        (closed)="closeDetails()"
      >
        @if (selected(); as req) {
          <p class="-mt-2 text-sm text-muted">
            {{ req.user?.name ? req.user?.name + ' · ' : '' }}{{ req.user?.email }}
          </p>

          <dl class="mt-5 space-y-4">
            <div>
              <dt class="eyebrow">Justificativa</dt>
              <dd class="mt-1 text-sm whitespace-pre-line">{{ req.justification }}</dd>
            </div>
            @if (req.portfolioNotes) {
              <div>
                <dt class="eyebrow">Notas de portfólio</dt>
                <dd class="mt-1 text-sm whitespace-pre-line">{{ req.portfolioNotes }}</dd>
              </div>
            }
            @if (req.voiceStyles && req.voiceStyles.length > 0) {
              <div>
                <dt class="eyebrow">Estilos de voz</dt>
                <dd class="mt-2 flex flex-wrap gap-1.5">
                  @for (style of req.voiceStyles; track style) {
                    <span class="badge">{{ style }}</span>
                  }
                </dd>
              </div>
            }
            @if (req.companyName) {
              <div>
                <dt class="eyebrow">Empresa</dt>
                <dd class="mt-1 text-sm">{{ req.companyName }}</dd>
              </div>
            }
            @if (req.specialty) {
              <div>
                <dt class="eyebrow">Especialidade</dt>
                <dd class="mt-1 text-sm">{{ req.specialty }}</dd>
              </div>
            }
          </dl>

          <p class="mt-5 border-t border-border pt-4 text-xs text-muted tabular-nums">
            Criada em {{ formatDate(req.createdAt) }}
            @if (req.reviewedAt) {
              · Revisada em {{ formatDate(req.reviewedAt) }}
            }
          </p>

          @if (req.status === 'REJECTED' && req.rejectionReason) {
            <p class="alert alert-danger mt-4 block">
              <strong>Motivo da rejeição:</strong> {{ req.rejectionReason }}
            </p>
          }

          @if (req.status === 'PENDING' && showRejectForm()) {
            <div class="mt-5 border-t border-border pt-5">
              <label for="reject-reason" class="form-label">Motivo da rejeição (opcional)</label>
              <textarea
                id="reject-reason"
                [(ngModel)]="rejectReason"
                rows="3"
                name="reason"
                placeholder="Explique brevemente o motivo. O usuário verá este texto."
                class="form-input"
              ></textarea>
            </div>
          }

          @if (actionError()) {
            <p class="alert alert-danger mt-4" role="alert">{{ actionError() }}</p>
          }
        }

        @if (selected()?.status === 'PENDING') {
          <footer uiModalFooter class="ui-dialog__footer">
            @if (showRejectForm()) {
              <button type="button" class="btn-ghost" (click)="cancelReject()">Voltar</button>
              <button
                type="button"
                class="btn-danger"
                [disabled]="actionLoading()"
                [attr.aria-busy]="actionLoading() || null"
                (click)="confirmReject(selected()!)"
              >
                @if (actionLoading()) {
                  <ui-loader size="sm" />
                }
                Confirmar rejeição
              </button>
            } @else {
              <button
                type="button"
                class="btn-secondary"
                [disabled]="actionLoading()"
                (click)="startReject()"
              >
                <svg [lucideIcon]="icons.reject" class="size-4" aria-hidden="true"></svg>
                Rejeitar
              </button>
              <button
                type="button"
                class="btn-primary"
                [disabled]="actionLoading()"
                [attr.aria-busy]="actionLoading() || null"
                (click)="approve(selected()!)"
              >
                @if (actionLoading()) {
                  <ui-loader size="sm" />
                } @else {
                  <svg [lucideIcon]="icons.approve" class="size-4" aria-hidden="true"></svg>
                }
                Aprovar
              </button>
            }
          </footer>
        }
      </ui-modal>
    </div>
  `,
})
export class RoleRequestsAdminComponent implements OnInit {
  private readonly roleRequestService = inject(RoleRequestService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly notify = inject(NotificationService);

  protected readonly icons = { approve: LucideCheck, reject: LucideX };
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly detailsOpen = signal(false);
  protected readonly actionLoading = signal(false);
  protected readonly actionError = signal<string | undefined>(undefined);
  protected readonly requests = signal<RoleRequest[]>([]);
  protected readonly status = signal<RoleRequestStatus | undefined>('PENDING');
  protected readonly selected = signal<RoleRequest | null>(null);
  protected readonly showRejectForm = signal(false);
  protected rejectReason = '';

  protected readonly filters: Array<{ label: string; value: RoleRequestStatus | undefined }> = [
    { label: 'Pendentes', value: 'PENDING' },
    { label: 'Aprovadas', value: 'APPROVED' },
    { label: 'Rejeitadas', value: 'REJECTED' },
    { label: 'Todos', value: undefined },
  ];

  ngOnInit(): void {
    this.fetch();
  }

  protected statusFilterLabel(): string {
    const current = this.status();
    if (current === 'PENDING') return 'pendente';
    if (current === 'APPROVED') return 'aprovada';
    if (current === 'REJECTED') return 'rejeitada';
    return 'por aqui';
  }

  protected setStatus(status: RoleRequestStatus | undefined): void {
    this.status.set(status);
    this.fetch();
  }

  protected fetch(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.roleRequestService
      .listAll({ status: this.status() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.requests.set(response.items);
          this.loading.set(false);
        },
        error: () => {
          this.failed.set(true);
          this.loading.set(false);
        },
      });
  }

  protected openDetails(req: RoleRequest): void {
    this.selected.set(req);
    this.showRejectForm.set(false);
    this.rejectReason = '';
    this.actionError.set(undefined);
    this.detailsOpen.set(true);
  }

  /** O conteúdo continua montado até o fim da animação de saída; openDetails o reinicia. */
  protected closeDetails(): void {
    this.detailsOpen.set(false);
  }

  protected startReject(): void {
    this.actionError.set(undefined);
    this.showRejectForm.set(true);
  }

  protected cancelReject(): void {
    this.showRejectForm.set(false);
    this.rejectReason = '';
  }

  protected approve(req: RoleRequest): void {
    this.actionLoading.set(true);
    this.actionError.set(undefined);
    this.roleRequestService
      .approve(req.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.actionLoading.set(false);
          this.closeDetails();
          this.notify.success(
            `Solicitação aprovada. ${this.userName(req)} agora é ${this.roleLabel(req.requestedRole)}.`,
          );
          this.fetch();
        },
        error: (err) => {
          this.actionLoading.set(false);
          this.actionError.set(err?.error?.message ?? 'Não foi possível aprovar. Tente de novo.');
        },
      });
  }

  protected confirmReject(req: RoleRequest): void {
    this.actionLoading.set(true);
    this.actionError.set(undefined);
    this.roleRequestService
      .reject(req.id, this.rejectReason || undefined)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.actionLoading.set(false);
          this.closeDetails();
          this.notify.success('Solicitação rejeitada.');
          this.fetch();
        },
        error: (err) => {
          this.actionLoading.set(false);
          this.actionError.set(err?.error?.message ?? 'Não foi possível rejeitar. Tente de novo.');
        },
      });
  }

  protected roleLabel(role: string): string {
    return roleLabel(role as UserRole);
  }

  private userName(req: RoleRequest): string {
    return req.user?.name || req.user?.email || 'O usuário';
  }

  protected statusLabel(status: string): string {
    if (status === 'PENDING') return 'Em análise';
    if (status === 'APPROVED') return 'Aprovada';
    if (status === 'REJECTED') return 'Rejeitada';
    return status;
  }

  protected statusTone(status: string): UiTone {
    if (status === 'PENDING') return 'warning';
    if (status === 'APPROVED') return 'success';
    if (status === 'REJECTED') return 'danger';
    return 'neutral';
  }

  protected formatDate(date: string): string {
    return new Date(date).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
}
