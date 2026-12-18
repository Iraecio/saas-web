import { WalletsListPage } from '../../../wallet-admin/pages/wallets/wallets';
import { ImpersonationService } from '../../../../core/services/impersonation';
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { LucideChevronRight, LucideRefreshCw, LucideSearch } from '@lucide/angular';
import { EMPTY, Subject, catchError, debounceTime, merge, switchMap } from 'rxjs';
import { ROLE_LABELS } from '../../../../core/models/user-role-presentation';
import { UserRole } from '../../../../core/models/user.model';
import { ApiService } from '../../../../core/services/api';
import { AppStateService } from '../../../../core/services/app-state';
import { UiLoaderComponent } from '../../../../shared/ui/loader/ui-loader';
import { ProfessionalsListPage } from '../../../professionals/pages/list/list';
import { AccessPolicyService } from '../../../../core/services/access-policy';
import { RegisterProfessional } from './register-professional';
import { Directory, verificationLabels } from './models';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    RouterLink,
    ProfessionalsListPage,
    WalletsListPage,
    RegisterProfessional,
    UiLoaderComponent,
    LucideChevronRight,
    LucideRefreshCw,
    LucideSearch,
  ],
  templateUrl: './directory.html',
})
export class DirectoryPage {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly state = inject(AppStateService);
  private readonly inspection = inject(ImpersonationService);
  private readonly role = computed(() => this.inspection.effectiveRole() ?? this.state.userRole());
  readonly policy = inject(AccessPolicyService);
  readonly platform = computed(() => this.role() === 'SUPER_ADMIN');
  readonly tabs = computed(() =>
    !this.platform()
      ? [
          { id: '', label: 'Minha rede' },
          { id: 'catalog', label: 'Catálogo profissional' },
        ]
      : [
          { id: '', label: 'Todos' },
          { id: 'clients', label: 'Clientes' },
          { id: 'professionals', label: 'Profissionais' },
          { id: 'resellers', label: 'Revendas' },
          { id: 'team', label: 'Equipe' },
          { id: 'wallets', label: 'Carteiras' },
          { id: 'emails', label: 'Trocas de e-mail' },
        ],
  );
  readonly labels = ROLE_LABELS;
  readonly verification = verificationLabels;
  readonly filters = signal<Record<string, string>>({});
  readonly tab = computed(() => this.filters()['tab'] || '');
  readonly roles = computed(() =>
    (Object.keys(ROLE_LABELS) as UserRole[]).filter((role) => {
      const pro = role === 'VOICE_ACTOR' || role === 'PRODUCER';
      if (this.tab() === 'professionals') return pro;
      if (this.tab() === 'team')
        return (
          role === 'RESELLER_MANAGER' ||
          (this.platform() && ['ADMIN', 'SUPER_ADMIN'].includes(role))
        );
      return this.platform() || pro || role === 'CLIENT';
    }),
  );
  readonly showProfessionalFilters = computed(
    () =>
      ['', 'professionals'].includes(this.tab()) &&
      ['', 'VOICE_ACTOR', 'PRODUCER'].includes(this.filters()['role'] || ''),
  );
  readonly result = signal<Directory | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly reload = new Subject<void>();
  readonly search = new Subject<string>();
  private pendingSearch = '';

  constructor() {
    this.search.pipe(debounceTime(300), takeUntilDestroyed()).subscribe((term) => {
      if (term === this.pendingSearch && term !== (this.filters()['search'] || ''))
        this.change('search', term);
    });
    merge(this.route.queryParams, this.reload)
      .pipe(
        switchMap(() => {
          const params = this.route.snapshot.queryParamMap;
          const values: Record<string, string> = {};
          for (const key of [
            'tab',
            'search',
            'role',
            'status',
            'scope',
            'verification',
            'sort',
            'page',
          ]) {
            const value = params.get(key);
            if (value) values[key] = value;
          }
          if (!this.tabs().some((t) => t.id === values['tab'])) delete values['tab'];
          if (!this.platform()) {
            delete values['scope'];
            if (!['CLIENT', 'VOICE_ACTOR', 'PRODUCER'].includes(values['role']))
              delete values['role'];
          }
          this.filters.set(values);
          this.pendingSearch = values['search'] || '';
          this.result.set(null);
          this.error.set('');
          this.loading.set(false);
          if (['catalog', 'wallets'].includes(this.tab())) return EMPTY;
          this.loading.set(true);
          const { tab, ...filters } = values;
          return this.api.get<Directory>('/user-directory', { ...filters, group: tab }).pipe(
            catchError((e: Error) => {
              this.error.set(e.message || 'Não foi possível consultar os usuários.');
              this.loading.set(false);
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((data) => {
        this.result.set(data);
        this.loading.set(false);
      });
  }

  onSearch(term: string) {
    this.pendingSearch = term.trim();
    this.search.next(this.pendingSearch);
  }

  change(key: string, value: string | number) {
    const queryParams = { ...this.filters(), page: null, [key]: value || null };
    if (key === 'role' && value && !['PRODUCER', 'VOICE_ACTOR'].includes(String(value))) {
      delete queryParams['scope'];
      delete queryParams['verification'];
    }
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      replaceUrl: key === 'search',
    });
  }
}
