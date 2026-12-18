import { AccountEmail } from './account-email';
import { ClientCredits } from './client-credits';
import { WalletDetailAdminPage } from '../../../wallet-admin/pages/wallet-detail/wallet-detail';
import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { LucideArrowLeft } from '@lucide/angular';
import { EMPTY, Observable, Subject, catchError, filter, finalize, merge, switchMap } from 'rxjs';
import { ROLE_LABELS } from '../../../../core/models/user-role-presentation';
import { ApiService } from '../../../../core/services/api';
import { AppStateService } from '../../../../core/services/app-state';
import { AccessPolicyService } from '../../../../core/services/access-policy';
import { ImpersonationService } from '../../../../core/services/impersonation';
import { NotificationService } from '../../../../core/services/notification';
import { UiDialogService } from '../../../../shared/ui/dialog/dialog';
import { UiLoaderComponent } from '../../../../shared/ui/loader/ui-loader';
import { ORDER_STATUS_LABELS } from '../../../orders/order-status.util';
import { AccessPolicyPage } from '../../../settings/pages/access-policy/access-policy';
import { Member, MemberDetail, verificationLabels } from './models';
import { ProfessionalPanel } from './professional-panel';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    RouterLink,
    FormsModule,
    LucideArrowLeft,
    UiLoaderComponent,
    AccessPolicyPage,
    ClientCredits,
    AccountEmail,
    ProfessionalPanel,
    WalletDetailAdminPage,
  ],
  templateUrl: './member.html',
})
export class MemberPage {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly dialog = inject(UiDialogService);
  private readonly notify = inject(NotificationService);
  private readonly inspection = inject(ImpersonationService);
  private readonly destroyRef = inject(DestroyRef);
  readonly policy = inject(AccessPolicyService);
  readonly state = inject(AppStateService);
  readonly platform = computed(
    () => (this.inspection.effectiveRole() ?? this.state.userRole()) === 'SUPER_ADMIN',
  );
  readonly owner = computed(
    () => this.state.userRole() === 'RESELLER' && this.detail()?.user.role !== 'RESELLER_MANAGER',
  );
  readonly canOrder = computed(() => {
    const user = this.detail()?.user;
    return (
      (this.platform() || this.owner() || this.state.userRole() === 'RESELLER_MANAGER') &&
      user?.role === 'CLIENT' &&
      user.isActive &&
      !user.networkBlocked &&
      !!user.resellerId &&
      !this.policy.blockedByPolicy('OrderOnBehalfController.create')
    );
  });
  readonly labels = ROLE_LABELS;
  readonly verification = verificationLabels;
  readonly orderLabels: Record<string, string> = ORDER_STATUS_LABELS;
  readonly detail = signal<MemberDetail | null>(null);
  readonly error = signal('');
  readonly saving = signal(false);
  readonly reload = new Subject<void>();
  readonly sections = computed(() => [
    { id: 'profile', label: 'Cadastro' },
    ...(this.detail()?.user.profileId ? [{ id: 'services', label: 'Serviços e repasses' }] : []),
    ...(this.owner() &&
    this.detail()?.user.role === 'CLIENT' &&
    this.detail()?.user.isActive &&
    !this.policy.blockedByPolicy('ManualGrantController.grant') &&
    !this.policy.blockedByPolicy('ManualGrantController.summary')
      ? [{ id: 'credits', label: 'Créditos' }]
      : []),
    ...(this.platform() || this.owner() ? [{ id: 'permissions', label: 'Permissões' }] : []),
    ...(this.platform()
      ? [
          { id: 'orders', label: 'Pedidos' },
          { id: 'wallet', label: 'Carteira' },
          { id: 'audit', label: 'Auditoria' },
        ]
      : []),
  ]);
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  readonly section = computed(() => {
    const requested = this.params().get('section');
    return this.sections().find((s) => s.id === requested)?.id || 'profile';
  });
  reason = '';
  name = '';

  constructor() {
    merge(this.route.paramMap, this.reload)
      .pipe(
        switchMap(() => {
          this.detail.set(null);
          this.error.set('');
          this.reason = '';
          const id = this.route.snapshot.paramMap.get('id')!;
          return this.api.get<MemberDetail>(`/user-directory/${encodeURIComponent(id)}`).pipe(
            catchError((e: Error) => {
              this.error.set(e.message || 'Não foi possível abrir a conta.');
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((detail) => {
        this.detail.set(detail);
        this.name = detail.user.name || '';
      });
  }

  select(id: string) {
    if (id === 'audit') this.reload.next();
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { section: id, walletSection: null, issue: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  rename(user: Member) {
    if (!this.owner() || this.name.trim().length < 2) return;
    this.perform(
      this.api.patch(`/user-directory/${user.id}`, { name: this.name.trim() }),
      'Nome atualizado.',
    );
  }

  support(user: Member, operation: 'reset' | 'block' | 'unblock') {
    const reason = this.reason.trim();
    if (!this.owner() || this.saving() || user.platformBlocked || reason.length < 5) return;
    const reset = operation === 'reset';
    const action = reset
      ? 'Enviar link de recuperação'
      : operation === 'block'
        ? 'Bloquear na rede'
        : 'Desbloquear na rede';
    const path = `/user-directory/${encodeURIComponent(user.id)}`;
    const request = this.dialog
      .confirm({
        title: action + '?',
        description: reset
          ? `O link será enviado apenas a ${user.email}.`
          : `A conta ${user.email} ${operation === 'block' ? 'perderá' : 'recuperará'} o acesso. A ação ficará registrada.`,
        confirmLabel: action,
        destructive: operation === 'block',
      })
      .pipe(
        filter(Boolean),
        switchMap(() =>
          reset
            ? this.api.post(path + '/password-reset', { reason })
            : this.api.patch(path + '/network-status', { operation, reason }),
        ),
      );
    this.perform(request, reset ? 'Solicitação de recuperação aceita.' : 'Acesso atualizado.');
  }

  toggle(user: Member) {
    if (!this.platform() || user.id === this.state.user()?.id || this.saving()) return;
    const action = user.isActive ? 'Bloquear' : 'Reativar';
    const request = this.dialog
      .confirm({
        title: `${action} conta?`,
        description: `${user.email} ${user.isActive ? 'perderá' : 'recuperará'} o acesso à plataforma.`,
        confirmLabel: action,
        destructive: user.isActive,
      })
      .pipe(
        filter(Boolean),
        switchMap(
          (): Observable<unknown> =>
            user.isActive
              ? this.api.deleteUser(user.id)
              : this.api.updateUser(user.id, { isActive: true }),
        ),
      );
    this.perform(request, 'Status atualizado.');
  }

  inspect(user: Member) {
    if (!this.platform() || !user.profileId || this.reason.trim().length < 5) return;
    this.perform(
      this.inspection.start(user.id, this.reason.trim()),
      'Inspeção iniciada em modo somente leitura.',
      () => {
        void this.router.navigate([
          '/admin/dashboard',
          user.role === 'VOICE_ACTOR' ? 'voice-actor' : 'producer',
        ]);
      },
    );
  }

  private perform(
    request: Observable<unknown>,
    message: string,
    success = () => this.reload.next(),
  ) {
    if (this.saving()) return;
    this.saving.set(true);
    request
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.notify.success(message);
          success();
        },
        error: (e: Error) => this.notify.error(e.message || 'Não foi possível concluir a ação.'),
      });
  }
}
