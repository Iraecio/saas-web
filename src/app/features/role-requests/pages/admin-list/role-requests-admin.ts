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
import { RoleRequest, RoleRequestStatus } from '../../../../core/models/role-request.model';
import { RoleRequestService } from '../../services/role-request';

const ROLE_LABEL: Record<string, string> = {
  RESELLER: 'Revendedor',
  VOICE_ACTOR: 'Locutor',
  PRODUCER: 'Produtor',
  CLIENT: 'Cliente',
};

@Component({
  selector: 'app-role-requests-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  template: `
    <div class="p-6 space-y-6">
      <header>
        <h1 class="text-3xl font-bold text-foreground">Solicitações de Papel</h1>
        <p class="mt-1 text-sm text-muted">
          Aprove ou rejeite pedidos de mudança de papel
        </p>
      </header>

      <!-- Filtros -->
      <div class="flex gap-2 flex-wrap">
        @for (filter of filters; track filter.value) {
          <button
            (click)="setStatus(filter.value)"
            class="rounded-lg px-4 py-2 text-sm font-medium transition"
            [class.bg-violet-600]="status() === filter.value"
            [class.text-white]="status() === filter.value"
            [class.bg-white]="status() !== filter.value"
            [class.text-neutral-700]="status() !== filter.value"
            [class.ring-1]="status() !== filter.value"
            [class.ring-neutral-200]="status() !== filter.value"
            [class.dark:bg-neutral-800]="status() !== filter.value"
            [class.dark:text-neutral-300]="status() !== filter.value"
            [class.dark:ring-neutral-700]="status() !== filter.value"
          >
            {{ filter.label }}
          </button>
        }
      </div>

      @if (loading()) {
        <div class="flex justify-center py-12">
          <div
            class="h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent"
          ></div>
        </div>
      } @else if (requests().length === 0) {
        <div
          class="rounded-xl border-2 border-dashed border-border bg-surface p-12 text-center"
        >
          <div class="text-5xl">📭</div>
          <h2 class="mt-4 text-lg font-semibold text-foreground">
            Nenhuma solicitação {{ statusFilterLabel() }}
          </h2>
        </div>
      } @else {
        <div
          class="overflow-hidden rounded-xl bg-surface shadow-sm ring-1 ring-border"
        >
          <table class="min-w-full divide-y divide-border">
            <thead class="bg-surface-subtle">
              <tr>
                <th
                  class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted"
                >
                  Usuário
                </th>
                <th
                  class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted"
                >
                  Papel
                </th>
                <th
                  class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted"
                >
                  Data
                </th>
                <th
                  class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted"
                >
                  Status
                </th>
                <th
                  class="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-muted"
                >
                  Ações
                </th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border">
              @for (req of requests(); track req.id) {
                <tr class="hover:bg-surface-subtle">
                  <td class="px-5 py-4 text-sm">
                    <p class="font-medium text-foreground">
                      {{ req.user?.name || req.user?.email }}
                    </p>
                    <p class="text-xs text-muted">{{ req.user?.email }}</p>
                  </td>
                  <td class="px-5 py-4 text-sm">
                    <span
                      class="rounded-md bg-brand-subtle px-2 py-1 text-xs font-medium text-brand"
                    >
                      {{ roleLabel(req.requestedRole) }}
                    </span>
                  </td>
                  <td class="px-5 py-4 text-sm text-muted">
                    {{ formatDate(req.createdAt) }}
                  </td>
                  <td class="px-5 py-4 text-sm">
                    <span
                      class="rounded-full px-3 py-1 text-xs font-semibold"
                      [class]="statusBadgeClass(req.status)"
                    >
                      {{ statusLabel(req.status) }}
                    </span>
                  </td>
                  <td class="px-5 py-4 text-right text-sm">
                    <button
                      (click)="openDetails(req)"
                      class="rounded-lg bg-brand-subtle px-3 py-1.5 text-xs font-semibold text-brand hover:bg-brand-subtle transition"
                    >
                      Ver detalhes
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

      <!-- Modal de detalhes -->
      @if (selected(); as req) {
        <div
          class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          (click)="closeDetails()"
        >
          <div
            class="w-full max-w-2xl rounded-xl bg-surface p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
            (click)="$event.stopPropagation()"
          >
            <div class="flex items-start justify-between">
              <div>
                <h2 class="text-xl font-bold text-foreground">
                  Solicitação para {{ roleLabel(req.requestedRole) }}
                </h2>
                <p class="mt-1 text-sm text-muted">
                  {{ req.user?.name || '' }} · {{ req.user?.email }}
                </p>
              </div>
              <button
                (click)="closeDetails()"
                class="rounded-lg p-2 text-muted hover:bg-surface-subtle"
              >
                ✕
              </button>
            </div>

            <div class="mt-6 space-y-4">
              <div>
                <h3 class="text-xs font-semibold uppercase tracking-wider text-muted">
                  Justificativa
                </h3>
                <p class="mt-1 text-sm text-foreground">
                  {{ req.justification }}
                </p>
              </div>

              @if (req.portfolioNotes) {
                <div>
                  <h3 class="text-xs font-semibold uppercase tracking-wider text-muted">
                    Notas de Portfólio
                  </h3>
                  <p class="mt-1 text-sm text-foreground">
                    {{ req.portfolioNotes }}
                  </p>
                </div>
              }

              @if (req.voiceStyles && req.voiceStyles.length > 0) {
                <div>
                  <h3 class="text-xs font-semibold uppercase tracking-wider text-muted">
                    Estilos de voz
                  </h3>
                  <div class="mt-2 flex flex-wrap gap-2">
                    @for (style of req.voiceStyles; track style) {
                      <span
                        class="rounded-md bg-brand-subtle px-2 py-1 text-xs text-brand"
                      >
                        {{ style }}
                      </span>
                    }
                  </div>
                </div>
              }

              @if (req.companyName) {
                <div>
                  <h3 class="text-xs font-semibold uppercase tracking-wider text-muted">
                    Empresa
                  </h3>
                  <p class="mt-1 text-sm text-foreground">
                    {{ req.companyName }}
                  </p>
                </div>
              }

              @if (req.specialty) {
                <div>
                  <h3 class="text-xs font-semibold uppercase tracking-wider text-muted">
                    Especialidade
                  </h3>
                  <p class="mt-1 text-sm text-foreground">
                    {{ req.specialty }}
                  </p>
                </div>
              }

              <div class="border-t border-border pt-4">
                <p class="text-xs text-muted">
                  Criada em {{ formatDate(req.createdAt) }}
                  @if (req.reviewedAt) {
                    · Revisada em {{ formatDate(req.reviewedAt) }}
                  }
                </p>
              </div>

              @if (req.status === 'REJECTED' && req.rejectionReason) {
                <div class="rounded-lg bg-danger-subtle p-3">
                  <p class="text-sm text-danger">
                    <strong>Motivo da rejeição:</strong> {{ req.rejectionReason }}
                  </p>
                </div>
              }
            </div>

            @if (req.status === 'PENDING') {
              <div class="mt-6 border-t border-border pt-6">
                @if (showRejectForm()) {
                  <div class="space-y-3">
                    <label class="block text-sm font-medium text-foreground">
                      Motivo da rejeição (opcional)
                    </label>
                    <textarea
                      [(ngModel)]="rejectReason"
                      rows="3"
                      name="reason"
                      placeholder="Explique brevemente o motivo..."
                      class="w-full rounded-lg border border-border bg-surface-subtle px-4 py-3 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-brand dark:text-white"
                    ></textarea>
                    <div class="flex justify-end gap-2">
                      <button
                        (click)="cancelReject()"
                        class="rounded-lg px-4 py-2 text-sm font-semibold text-muted hover:bg-surface-subtle"
                      >
                        Cancelar
                      </button>
                      <button
                        (click)="confirmReject(req)"
                        [disabled]="actionLoading()"
                        class="rounded-lg bg-danger px-4 py-2 text-sm font-semibold text-surface hover:bg-danger-hover disabled:opacity-50"
                      >
                        Confirmar Rejeição
                      </button>
                    </div>
                  </div>
                } @else {
                  @if (actionError()) {
                    <div
                      class="mb-3 rounded-lg bg-danger-subtle p-3 text-sm text-danger"
                    >
                      {{ actionError() }}
                    </div>
                  }
                  <div class="flex justify-end gap-2">
                    <button
                      (click)="startReject()"
                      class="rounded-lg bg-danger-subtle px-4 py-2 text-sm font-semibold text-danger hover:bg-danger-subtle"
                    >
                      ❌ Rejeitar
                    </button>
                    <button
                      (click)="approve(req)"
                      [disabled]="actionLoading()"
                      class="rounded-lg bg-success px-4 py-2 text-sm font-semibold text-surface hover:bg-success disabled:opacity-50"
                    >
                      ✅ Aprovar
                    </button>
                  </div>
                }
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class RoleRequestsAdminComponent implements OnInit {
  private readonly roleRequestService = inject(RoleRequestService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly loading = signal(true);
  protected readonly actionLoading = signal(false);
  protected readonly actionError = signal<string | undefined>(undefined);
  protected readonly requests = signal<RoleRequest[]>([]);
  protected readonly status = signal<RoleRequestStatus | undefined>('PENDING');
  protected readonly selected = signal<RoleRequest | null>(null);
  protected readonly showRejectForm = signal(false);
  protected rejectReason = '';

  protected readonly filters: Array<{ label: string; value: RoleRequestStatus | undefined }> = [
    { label: 'Pendentes', value: 'PENDING' },
    { label: 'Aprovados', value: 'APPROVED' },
    { label: 'Rejeitados', value: 'REJECTED' },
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
    return '';
  }

  protected setStatus(status: RoleRequestStatus | undefined): void {
    this.status.set(status);
    this.fetch();
  }

  private fetch(): void {
    this.loading.set(true);
    this.roleRequestService
      .listAll({ status: this.status() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.requests.set(response.items);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  protected openDetails(req: RoleRequest): void {
    this.selected.set(req);
    this.showRejectForm.set(false);
    this.rejectReason = '';
    this.actionError.set(undefined);
  }

  protected closeDetails(): void {
    this.selected.set(null);
    this.showRejectForm.set(false);
    this.rejectReason = '';
  }

  protected startReject(): void {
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
          this.fetch();
        },
        error: (err) => {
          this.actionLoading.set(false);
          this.actionError.set(err?.error?.message ?? 'Erro ao aprovar');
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
          this.fetch();
        },
        error: (err) => {
          this.actionLoading.set(false);
          this.actionError.set(err?.error?.message ?? 'Erro ao rejeitar');
        },
      });
  }

  protected roleLabel(role: string): string {
    return ROLE_LABEL[role] ?? role;
  }

  protected statusLabel(status: string): string {
    if (status === 'PENDING') return 'Em análise';
    if (status === 'APPROVED') return 'Aprovado';
    if (status === 'REJECTED') return 'Rejeitado';
    return status;
  }

  protected statusBadgeClass(status: string): string {
    if (status === 'PENDING')
      return 'bg-warning-subtle text-warning';
    if (status === 'APPROVED')
      return 'bg-success-subtle text-success';
    if (status === 'REJECTED')
      return 'bg-danger-subtle text-danger';
    return 'bg-surface-subtle text-foreground';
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
