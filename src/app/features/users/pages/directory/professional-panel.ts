import { AccessPolicyService } from '../../../../core/services/access-policy';
import { CurrencyPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Observable, finalize } from 'rxjs';
import {
  ProfessionalCatalogVisibility,
  ProfessionalOffering,
} from '../../../../core/models/professional.model';
import { NotificationService } from '../../../../core/services/notification';
import { UiLoaderComponent } from '../../../../shared/ui/loader/ui-loader';
import { ProfessionalService } from '../../../professionals/services/professional';

@Component({
  selector: 'app-professional-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, CurrencyPipe, UiLoaderComponent],
  template: `
    <div class="space-y-5">
      @if (settingsError()) {
        <p role="alert" class="text-sm text-danger">{{ settingsError() }}</p>
        <button class="btn-secondary" (click)="loadSettings()">Tentar novamente</button>
      } @else if (!ready()) {
        <ui-loader label="Consultando configuração" />
      } @else if (platform()) {
        <div class="flex flex-wrap items-end gap-3">
          <label class="grow"
            ><span class="form-label">Renegociação de repasses</span>
            <select class="form-input w-full" [(ngModel)]="choice" [disabled]="saving()">
              <option [ngValue]="null">Usar padrão da plataforma</option>
              <option [ngValue]="true">Habilitar renegociação</option>
              <option [ngValue]="false">Desabilitar renegociação</option>
            </select>
          </label>
          <button
            class="btn-primary"
            [disabled]="saving() || choice === enabled()"
            (click)="save()"
          >
            {{ saving() ? 'Salvando…' : 'Salvar' }}
          </button>
        </div>
      } @else {
        <div class="flex flex-wrap items-center justify-between gap-3">
          <p class="text-sm">
            {{ enabled() ? 'Publicado no catálogo da revenda' : 'Oculto no catálogo da revenda' }}
          </p>
          <button class="btn-secondary" [disabled]="saving()" (click)="save()">
            {{
              saving() ? 'Salvando…' : enabled() ? 'Ocultar dos clientes' : 'Publicar para clientes'
            }}
          </button>
        </div>
      }
      @if (!settingsOnly()) {
        <h2 class="font-semibold">Serviços e repasses</h2>
        @if (error()) {
          <p role="alert" class="text-sm text-danger">{{ error() }}</p>
          <button class="btn-secondary" (click)="loadServices()">Tentar novamente</button>
        } @else if (offerings(); as items) {
          @for (item of items; track item.serviceId) {
            <article
              class="flex items-center justify-between gap-4 border-t border-border pt-4 text-sm"
            >
              <div>
                <h3 class="font-semibold">{{ item.serviceName }}</h3>
                <p class="text-muted">
                  {{ item.scope === 'GLOBAL' ? 'Global' : 'Particular' }} ·
                  {{ item.active ? 'Ativo' : 'Inativo' }}
                </p>
              </div>
              <strong class="shrink-0 tabular-nums">{{
                item.priceCents / 100 | currency: 'BRL'
              }}</strong>
              @if (
                !platform() &&
                item.scope === 'PARTICULAR' &&
                !policy.blockedByPolicy(
                  'ProfessionalPricingController.' + (item.active ? 'deactivate' : 'activate')
                )
              ) {
                <button
                  type="button"
                  class="btn-secondary"
                  [disabled]="saving()"
                  (click)="toggle(item)"
                >
                  {{ item.active ? 'Desativar oferta' : 'Ativar oferta' }}
                </button>
              }
            </article>
          } @empty {
            <p class="text-sm text-muted">Nenhum serviço configurado.</p>
          }
        } @else {
          <ui-loader label="Consultando serviços" />
        }
      }
    </div>
  `,
})
export class ProfessionalPanel {
  readonly settingsOnly = input(false);
  readonly userId = input.required<string>();
  readonly platform = input.required<boolean>();
  private readonly svc = inject(ProfessionalService);
  private readonly notify = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  readonly offerings = signal<ProfessionalOffering[] | null>(null);
  readonly error = signal('');
  readonly settingsError = signal('');
  readonly ready = signal(false);
  readonly saving = signal(false);
  readonly enabled = signal<boolean | null>(null);
  choice: boolean | null = null;

  readonly policy = inject(AccessPolicyService);
  toggle(item: ProfessionalOffering) {
    if (this.saving()) return;
    this.saving.set(true);
    this.svc
      .setOfferingActive(this.userId(), item.serviceId, !item.active)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: () => {
          this.notify.success(item.active ? 'Oferta desativada.' : 'Oferta ativada.');
          this.loadServices();
        },
        error: (e: Error) => this.notify.error(e.message || 'Não foi possível alterar a oferta.'),
      });
  }

  ngOnInit() {
    if (!this.settingsOnly()) this.loadServices();
    this.loadSettings();
  }

  loadServices() {
    this.error.set('');
    this.svc
      .listOfferings(this.userId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (items) => this.offerings.set(items),
        error: () => this.error.set('Não foi possível consultar os serviços.'),
      });
  }

  loadSettings() {
    this.settingsError.set('');
    const request: Observable<ProfessionalCatalogVisibility | { enabled: boolean | null }> =
      this.platform()
        ? this.svc.getNegotiationOverride(this.userId())
        : this.svc.getCatalogVisibility();
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (value) => {
        this.choice =
          'enabled' in value ? value.enabled : !value.hiddenProfessionalIds.includes(this.userId());
        this.enabled.set(this.choice);
        this.ready.set(true);
      },
      error: () => this.settingsError.set('Não foi possível carregar a configuração profissional.'),
    });
  }

  save() {
    if (this.saving() || !this.ready()) return;
    this.saving.set(true);
    const request: Observable<ProfessionalCatalogVisibility | { enabled: boolean | null }> =
      this.platform()
        ? this.svc.setNegotiationOverride(this.userId(), this.choice)
        : this.svc.updateProfessionalVisibility(this.userId(), !this.enabled());
    request
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (value) => {
          this.enabled.set(
            'enabled' in value
              ? value.enabled
              : !value.hiddenProfessionalIds.includes(this.userId()),
          );
          this.notify.success('Configuração atualizada.');
        },
        error: (e: Error) =>
          this.notify.error(e.message || 'Não foi possível salvar a configuração.'),
      });
  }
}
