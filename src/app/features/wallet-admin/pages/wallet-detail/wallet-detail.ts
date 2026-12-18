import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { User } from '../../../../core/models/user.model';
import { AdminWalletDetail } from '../../../../core/models/wallet-admin.model';
import { REFUND_STATUS_LABELS } from '../../../../core/models/credit-presentation';
import { AccessPolicyService } from '../../../../core/services/access-policy';
import {
  UiMetricStripComponent,
  UiMetric,
} from '../../../../shared/ui/metric-strip/ui-metric-strip';
import { UiModalComponent } from '../../../../shared/ui/dialog/dialog';
import { UiLoaderComponent } from '../../../../shared/ui/loader/ui-loader';
import { formatCredits, WALLET_AUDIT_ACTIONS } from '../../services/wallet-admin.presentation';
import { WalletAdminService } from '../../services/wallet-admin';
import { IssueCreditsPage } from '../issue-credits/issue-credits';
import { CreditsSearchPage } from '../credits/credits';

@Component({
  selector: 'app-wallet-detail-admin',
  imports: [
    DatePipe,
    RouterLink,
    UiMetricStripComponent,
    UiModalComponent,
    UiLoaderComponent,
    IssueCreditsPage,
    CreditsSearchPage,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './wallet-detail.html',
})
export class WalletDetailAdminPage implements OnInit {
  private readonly service = inject(WalletAdminService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroy = inject(DestroyRef);
  private readonly policy = inject(AccessPolicyService);
  private readonly query = toSignal(this.route.queryParamMap, { requireSync: true });
  readonly user = input.required<User>();
  readonly wallet = signal<AdminWalletDetail | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly copied = signal(false);
  readonly issuing = signal(false);
  readonly issuer = viewChild(IssueCreditsPage);
  readonly canIssue = computed(
    () =>
      this.user().isActive &&
      !this.error() &&
      !this.loading() &&
      (!this.wallet() || this.wallet()?.accountStatus === 'ACTIVE') &&
      !this.policy.blockedByPolicy('WalletController.issueCredits'),
  );
  readonly tabs = [
    { id: 'overview', label: 'Resumo' },
    { id: 'credits', label: 'Extrato' },
    { id: 'pending', label: 'Pendências' },
    { id: 'audit', label: 'Histórico' },
  ];
  readonly section = computed(
    () => this.tabs.find((t) => t.id === this.query().get('walletSection'))?.id ?? 'overview',
  );
  readonly refundLabels = REFUND_STATUS_LABELS;
  readonly disputeLabels = {
    OPENED: 'Aberta',
    INVESTIGATING: 'Em investigação',
    RESOLVED: 'Resolvida',
    CHARGEBACK_FILED: 'Contestação registrada',
  };
  readonly actions = WALLET_AUDIT_ACTIONS;
  readonly metrics = computed<UiMetric[]>(() => {
    const w = this.wallet();
    if (!w) return [];
    return [
      { label: 'Disponíveis', value: formatCredits(w.availableCredits), tone: 'success' },
      { label: 'Reservados', value: formatCredits(w.frozenCredits) },
      { label: 'Recebidos', value: formatCredits(w.totalReceived) },
      { label: 'Consumidos', value: formatCredits(w.totalSpent) },
    ];
  });
  ngOnInit() {
    this.load(this.query().get('issue') === 'true');
  }
  load(openIssue = false) {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    this.wallet.set(null);
    const id = this.user().id;
    this.service
      .getWalletDetails(id)
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => {
          this.loading.set(false);
          if (openIssue && this.canIssue()) this.issuing.set(true);
        }),
      )
      .subscribe({
        next: (data) => {
          if (data.userId !== id) {
            this.error.set('A carteira não corresponde à conta selecionada.');
            return;
          }
          this.wallet.set(data);
        },
        error: (e: Error) => {
          if (!/wallet não encontrada/i.test(e.message))
            this.error.set(e.message || 'Não foi possível carregar a carteira.');
        },
      });
  }
  select(section: string) {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { walletSection: section, issue: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }
  closeIssue() {
    this.issuing.set(false);
    if (this.query().has('issue')) this.select(this.section());
  }
  onIssued() {
    this.issuing.set(false);
    this.select('overview');
    this.load();
  }
  async copyId(id: string) {
    try {
      await navigator.clipboard.writeText(id);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2500);
    } catch {
      this.copied.set(false);
    }
  }
}
