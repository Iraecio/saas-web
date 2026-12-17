import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { RoleRequest } from '../../../../core/models/role-request.model';
import { RoleRequestService } from '../../services/role-request';

const ROLE_LABEL: Record<string, string> = {
  RESELLER: 'Revendedor',
  VOICE_ACTOR: 'Locutor',
  PRODUCER: 'Produtor',
  CLIENT: 'Cliente',
};

@Component({
  selector: 'app-my-requests',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <div class="mx-auto max-w-4xl p-6 space-y-6">
      <header class="flex items-center justify-between">
        <div>
          <h1 class="text-3xl font-bold text-foreground">Minhas Solicitações</h1>
          <p class="mt-1 text-sm text-muted">
            Histórico de pedidos de mudança de papel
          </p>
        </div>
        @if (!hasPending()) {
          <a
            routerLink="/admin/role-requests/new"
            class="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-brand-foreground shadow transition hover:bg-brand-hover"
          >
            🎯 Nova Solicitação
          </a>
        }
      </header>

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
          <div class="text-5xl">📋</div>
          <h2 class="mt-4 text-lg font-semibold text-foreground">
            Você ainda não fez nenhuma solicitação
          </h2>
          <p class="mt-2 text-sm text-muted">
            Solicite mudança de papel para atuar como Revendedor, Locutor ou Produtor.
          </p>
          <a
            routerLink="/admin/role-requests/new"
            class="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-brand-foreground shadow transition hover:bg-brand-hover"
          >
            Criar primeira solicitação
          </a>
        </div>
      } @else {
        <ul class="space-y-3">
          @for (req of requests(); track req.id) {
            <li
              class="rounded-xl bg-surface p-5 shadow-sm ring-1 ring-border"
            >
              <div class="flex items-start justify-between gap-4">
                <div class="flex items-start gap-4">
                  <div
                    class="flex h-12 w-12 items-center justify-center rounded-xl text-2xl"
                    [class]="statusBgClass(req.status)"
                  >
                    {{ statusIcon(req.status) }}
                  </div>
                  <div>
                    <h3 class="text-base font-semibold text-foreground">
                      {{ roleLabel(req.requestedRole) }}
                    </h3>
                    <p class="mt-0.5 text-xs text-muted">
                      Criada em {{ formatDate(req.createdAt) }}
                      @if (req.reviewedAt) {
                        · Revisada em {{ formatDate(req.reviewedAt) }}
                      }
                    </p>
                    @if (req.justification) {
                      <p class="mt-2 line-clamp-2 text-sm text-muted">
                        "{{ req.justification }}"
                      </p>
                    }
                    @if (req.status === 'REJECTED' && req.rejectionReason) {
                      <p
                        class="mt-2 rounded-lg bg-danger-subtle p-2 text-sm text-danger"
                      >
                        <strong>Motivo da rejeição:</strong> {{ req.rejectionReason }}
                      </p>
                    }
                  </div>
                </div>
                <span
                  class="rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap"
                  [class]="statusBadgeClass(req.status)"
                >
                  {{ statusLabel(req.status) }}
                </span>
              </div>
            </li>
          }
        </ul>
      }
    </div>
  `,
})
export class MyRequestsComponent implements OnInit {
  private readonly roleRequestService = inject(RoleRequestService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly loading = signal(true);
  protected readonly requests = signal<RoleRequest[]>([]);

  protected readonly hasPending = computed(() =>
    this.requests().some((r) => r.status === 'PENDING'),
  );

  ngOnInit(): void {
    this.roleRequestService
      .listMine()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (requests) => {
          this.requests.set(requests);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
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

  protected statusIcon(status: string): string {
    if (status === 'PENDING') return '⏳';
    if (status === 'APPROVED') return '✅';
    if (status === 'REJECTED') return '❌';
    return '📋';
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

  protected statusBgClass(status: string): string {
    if (status === 'PENDING') return 'bg-warning-subtle';
    if (status === 'APPROVED') return 'bg-success-subtle';
    if (status === 'REJECTED') return 'bg-danger-subtle';
    return 'bg-surface-subtle';
  }

  protected formatDate(date: string): string {
    return new Date(date).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
}
