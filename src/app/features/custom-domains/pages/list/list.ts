import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CustomDomainService } from '../../services/custom-domain';
import { AppStateService } from '../../../../core/services/app-state';
import { DatePipe } from '@angular/common';
import { CustomDomain } from '../../../../core/models/custom-domain.model';
import { LucideGlobe } from '@lucide/angular';
import { NotificationService } from '../../../../core/services/notification';
import { UiDialogService, UiModalComponent } from '../../../../shared/ui/dialog/dialog';
import { UiLoaderComponent } from '../../../../shared/ui/loader/ui-loader';
import { UiPageHeaderComponent } from '../../../../shared/ui/page-header/ui-page-header';
import { UiStateComponent } from '../../../../shared/ui/state/ui-state';
import { UiStatusComponent } from '../../../../shared/ui/status/ui-status';

@Component({
  selector: 'app-custom-domains-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    DatePipe,
    UiLoaderComponent,
    UiModalComponent,
    UiPageHeaderComponent,
    UiStateComponent,
    UiStatusComponent,
  ],
  template: `
    <div class="page-root mx-auto max-w-3xl space-y-6 p-6">
      <ui-page-header
        title="Domínios customizados"
        description="Gerencie os domínios da sua revenda"
      />

      <ui-modal
        [open]="dnsOpen()"
        title="Domínio registrado"
        description="Configure o DNS do seu domínio conforme as instruções abaixo."
        (closed)="dnsOpen.set(false)"
      >
        <pre
          class="overflow-x-auto rounded-md bg-surface-subtle p-4 font-mono text-sm whitespace-pre-wrap break-all text-foreground"
          >{{ dnsInstructions() }}</pre
        >
        <footer uiModalFooter class="ui-dialog__footer">
          <button type="button" class="btn-primary" (click)="dnsOpen.set(false)">Entendido</button>
        </footer>
      </ui-modal>

      <section class="overflow-hidden rounded-xl border border-border bg-surface">
        <h2 class="border-b border-border px-5 py-4 text-base font-semibold">
          Domínios registrados
        </h2>

        @if (loading()) {
          <ui-state kind="loading" title="Carregando domínios" />
        } @else if (loadFailed()) {
          <ui-state kind="error" title="Não foi possível carregar os domínios">
            <button type="button" class="btn-secondary" (click)="loadDomains()">
              Tentar de novo
            </button>
          </ui-state>
        } @else if (domains().length === 0) {
          <ui-state
            [icon]="globeIcon"
            title="Nenhum domínio registrado"
            description="Registre um domínio abaixo para usar a plataforma com a sua marca."
          />
        } @else {
          <ul class="divide-y divide-border">
            @for (domain of domains(); track domain.id) {
              <li class="flex items-center justify-between gap-4 px-5 py-3">
                <div class="min-w-0">
                  <p class="truncate font-mono text-sm text-foreground">{{ domain.domain }}</p>
                  <p class="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                    <ui-status [tone]="domain.isActive ? 'success' : 'neutral'">
                      {{ domain.isActive ? 'Ativo' : 'Inativo' }}
                    </ui-status>
                    desde {{ domain.createdAt | date: 'dd/MM/yyyy' }}
                  </p>
                </div>
                @if (domain.isActive) {
                  <button
                    type="button"
                    class="btn-ghost min-h-9 text-danger"
                    [disabled]="deactivatingId() === domain.id"
                    [attr.aria-busy]="deactivatingId() === domain.id || null"
                    (click)="deactivate(domain)"
                  >
                    @if (deactivatingId() === domain.id) {
                      <ui-loader size="sm" />
                    }
                    Desativar
                  </button>
                }
              </li>
            }
          </ul>
        }
      </section>

      <section class="card">
        <h2 class="mb-4 text-base font-semibold">Registrar novo domínio</h2>

        <form [formGroup]="form" (ngSubmit)="register()" class="space-y-4" novalidate>
          <div>
            <label for="domain-name" class="form-label">Domínio</label>
            <input
              id="domain-name"
              type="text"
              formControlName="domain"
              placeholder="meudominio.com.br"
              autocapitalize="off"
              spellcheck="false"
              class="form-input font-mono"
              [attr.aria-describedby]="
                form.controls.domain.invalid && form.controls.domain.touched ? 'domain-error' : null
              "
            />
            @if (form.controls.domain.invalid && form.controls.domain.touched) {
              <p id="domain-error" class="form-error">Informe o domínio.</p>
            }
          </div>

          @if (registerError()) {
            <p class="alert alert-danger" role="alert">{{ registerError() }}</p>
          }

          <div class="flex justify-end">
            <button
              type="submit"
              class="btn-primary"
              [disabled]="registering()"
              [attr.aria-busy]="registering() || null"
            >
              @if (registering()) {
                <ui-loader size="sm" />
                Registrando…
              } @else {
                Registrar domínio
              }
            </button>
          </div>
        </form>
      </section>
    </div>
  `,
})
export class CustomDomainsListComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly appState = inject(AppStateService);
  private readonly domainService = inject(CustomDomainService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(UiDialogService);
  private readonly notify = inject(NotificationService);

  protected readonly globeIcon = LucideGlobe;
  readonly domains = signal<CustomDomain[]>([]);
  readonly loading = signal(true);
  readonly loadFailed = signal(false);
  readonly dnsOpen = signal(false);
  readonly deactivatingId = signal<string | null>(null);
  readonly registering = signal(false);
  readonly registerError = signal<string | undefined>(undefined);
  readonly dnsInstructions = signal<string | undefined>(undefined);

  private resellerId = '';

  readonly form = this.fb.nonNullable.group({
    domain: ['', Validators.required],
  });

  ngOnInit(): void {
    this.resellerId =
      this.route.snapshot.paramMap.get('resellerId') ?? this.appState.user()?.resellerId ?? '';
    this.loadDomains();
  }

  protected loadDomains(): void {
    if (!this.resellerId) {
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.loadFailed.set(false);
    this.domainService
      .listDomains(this.resellerId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (d) => {
          this.domains.set(d);
          this.loading.set(false);
        },
        error: () => {
          this.loadFailed.set(true);
          this.loading.set(false);
        },
      });
  }

  register(): void {
    if (!this.resellerId || this.registering()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      document.getElementById('domain-name')?.focus();
      return;
    }
    this.registering.set(true);
    this.registerError.set(undefined);

    this.domainService
      .registerDomain(this.resellerId, { domain: this.form.getRawValue().domain })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.registering.set(false);
          this.dnsInstructions.set(res.message);
          this.dnsOpen.set(true);
          this.form.reset();
          this.loadDomains();
        },
        error: (err: Error) => {
          this.registering.set(false);
          if (err.message?.includes('409') || err.message?.toLowerCase().includes('already')) {
            this.registerError.set('Este domínio já está registrado.');
          } else {
            this.registerError.set(err.message ?? 'Erro ao registrar domínio');
          }
        },
      });
  }

  deactivate(domain: CustomDomain): void {
    if (!this.resellerId) return;
    this.dialog
      .confirm({
        title: 'Desativar domínio?',
        description: `${domain.domain} deixa de abrir a plataforma até ser registrado de novo.`,
        confirmLabel: 'Desativar',
        destructive: true,
      })
      .subscribe((confirmed) => {
        if (confirmed) this.doDeactivate(domain);
      });
  }

  private doDeactivate(domain: CustomDomain): void {
    this.deactivatingId.set(domain.id);
    this.domainService
      .deactivateDomain(this.resellerId, domain.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.deactivatingId.set(null);
          this.domains.update((d) =>
            d.map((x) => (x.id === domain.id ? { ...x, isActive: false } : x)),
          );
          this.notify.success(`${domain.domain} desativado.`);
        },
        error: (err: Error) => {
          this.deactivatingId.set(null);
          this.notify.error(err.message || 'Não foi possível desativar o domínio.');
        },
      });
  }
}
