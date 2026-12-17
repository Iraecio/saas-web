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
import { LucideDynamicIcon, LucidePlus, LucideUserCog } from '@lucide/angular';
import { RoleRequest } from '../../../../core/models/role-request.model';
import { roleLabel } from '../../../../core/models/user-role-presentation';
import { UserRole } from '../../../../core/models/user.model';
import { UiPageHeaderComponent } from '../../../../shared/ui/page-header/ui-page-header';
import { UiStateComponent } from '../../../../shared/ui/state/ui-state';
import { UiStatusComponent, UiTone } from '../../../../shared/ui/status/ui-status';
import { RoleRequestService } from '../../services/role-request';

@Component({
  selector: 'app-my-requests',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    LucideDynamicIcon,
    UiPageHeaderComponent,
    UiStateComponent,
    UiStatusComponent,
  ],
  template: `
    <div class="page-root mx-auto max-w-4xl space-y-6 p-6">
      <ui-page-header
        title="Minhas solicitações"
        description="Histórico de pedidos de mudança de papel"
      >
        @if (!loading() && !hasPending() && requests().length > 0) {
          <a uiPageActions routerLink="/admin/role-requests/new" class="btn-primary">
            <svg [lucideIcon]="icons.plus" class="size-4" aria-hidden="true"></svg>
            Nova solicitação
          </a>
        }
      </ui-page-header>

      @if (loading()) {
        <ui-state kind="loading" title="Carregando solicitações" />
      } @else if (failed()) {
        <ui-state
          kind="error"
          title="Não foi possível carregar suas solicitações"
          description="Verifique sua conexão e tente de novo."
        >
          <button type="button" class="btn-secondary" (click)="load()">Tentar de novo</button>
        </ui-state>
      } @else if (requests().length === 0) {
        <div class="rounded-xl border border-dashed border-border-strong bg-surface">
          <ui-state
            [icon]="icons.userCog"
            title="Você ainda não fez nenhuma solicitação"
            description="Peça para atuar como Revendedor, Locutor ou Produtor. Um administrador analisa o pedido."
          >
            <a routerLink="/admin/role-requests/new" class="btn-primary">
              Criar primeira solicitação
            </a>
          </ui-state>
        </div>
      } @else {
        <ul
          class="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface"
        >
          @for (req of requests(); track req.id) {
            <li class="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
              <div class="min-w-0">
                <h2 class="text-base font-semibold text-foreground">
                  {{ roleLabel(req.requestedRole) }}
                </h2>
                <p class="mt-0.5 text-xs text-muted tabular-nums">
                  Criada em {{ formatDate(req.createdAt) }}
                  @if (req.reviewedAt) {
                    · Revisada em {{ formatDate(req.reviewedAt) }}
                  }
                </p>
                @if (req.justification) {
                  <p class="mt-2 line-clamp-2 text-sm text-muted">“{{ req.justification }}”</p>
                }
                @if (req.status === 'REJECTED' && req.rejectionReason) {
                  <p class="alert alert-danger mt-3 block">
                    <strong>Motivo da rejeição:</strong> {{ req.rejectionReason }}
                  </p>
                }
              </div>
              <ui-status class="self-start" [tone]="statusTone(req.status)">
                {{ statusLabel(req.status) }}
              </ui-status>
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

  protected readonly icons = { plus: LucidePlus, userCog: LucideUserCog };
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly requests = signal<RoleRequest[]>([]);

  protected readonly hasPending = computed(() =>
    this.requests().some((r) => r.status === 'PENDING'),
  );

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.roleRequestService
      .listMine()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (requests) => {
          this.requests.set(requests);
          this.loading.set(false);
        },
        error: () => {
          this.failed.set(true);
          this.loading.set(false);
        },
      });
  }

  protected roleLabel(role: string): string {
    return roleLabel(role as UserRole);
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
    });
  }
}
