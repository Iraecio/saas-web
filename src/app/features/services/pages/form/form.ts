import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AppStateService } from '../../../../core/services/app-state';
import { NotificationService } from '../../../../core/services/notification';
import { ServiceCatalogService } from '../../services/service-catalog';
import {
  CreateServiceDto,
  ProfessionalRole,
  ServiceScope,
  UpdateServiceDto,
} from '../../../../core/models/service.model';

@Component({
  selector: 'app-service-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  template: `
    <div class="p-6 max-w-2xl mx-auto space-y-6">
      <header>
        <h1 class="text-3xl font-bold text-foreground">
          {{ isEdit() ? 'Editar serviço' : 'Novo serviço' }}
        </h1>
        <p class="mt-1 text-sm text-muted">
          {{
            isAdmin()
              ? 'Serviço global da plataforma'
              : 'Exclusivo para profissionais particulares da sua revenda. Ative a oferta em Usuários → Serviços e repasses.'
          }}
        </p>
      </header>

      <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
        <div>
          <label for="service-name" class="form-label">Nome</label>
          <input id="service-name" class="form-input w-full" formControlName="name" />
        </div>

        <div>
          <label class="form-label">Descrição</label>
          <textarea class="form-input w-full" rows="2" formControlName="description"></textarea>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="service-professionalrole" class="form-label">Tipo de profissional</label>
            <select
              id="service-professionalrole"
              class="form-input w-full"
              formControlName="professionalRole"
            >
              <option value="VOICE_ACTOR">Locução</option>
              <option value="PRODUCER">Produção</option>
            </select>
          </div>
          <div>
            <label for="service-creditcost" class="form-label">Custo (créditos)</label>
            <input
              id="service-creditcost"
              type="number"
              min="1"
              class="form-input w-full"
              formControlName="creditCost"
            />
          </div>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="service-defaultpayoutcents" class="form-label"
              >Repasse padrão (centavos)</label
            >
            <input
              id="service-defaultpayoutcents"
              type="number"
              min="1"
              class="form-input w-full"
              formControlName="defaultPayoutCents"
            />
          </div>
          <div>
            <label for="service-maxrevisions" class="form-label">Revisões incluídas</label>
            <input
              id="service-maxrevisions"
              type="number"
              min="0"
              class="form-input w-full"
              formControlName="maxRevisions"
            />
          </div>
        </div>

        @if (form.controls.professionalRole.value === 'VOICE_ACTOR') {
          <div>
            <label for="service-maxdurationseconds" class="form-label"
              >Duração máxima (segundos)</label
            >
            <input
              id="service-maxdurationseconds"
              type="number"
              min="1"
              class="form-input w-full"
              formControlName="maxDurationSeconds"
            />
          </div>
        }

        @if (isEdit() && criticalChanged()) {
          <div
            class="rounded-lg border border-warning/30 bg-warning-subtle p-3 text-sm text-warning"
          >
            Você alterou campos que afetam o serviço (custo, repasse, revisões ou duração). A
            mudança afetará
            <strong>novos pedidos</strong>. Ao salvar, a confirmação de impacto será enviada.
          </div>
        }

        <div class="flex gap-3 pt-2">
          <button type="submit" class="btn-primary" [disabled]="form.invalid || saving()">
            {{ saving() ? 'Salvando...' : 'Salvar' }}
          </button>
          <button type="button" class="btn-secondary" (click)="cancel()">Cancelar</button>
        </div>
      </form>
    </div>
  `,
})
export class ServiceFormPage {
  private readonly fb = inject(FormBuilder);
  private readonly catalog = inject(ServiceCatalogService);
  private readonly appState = inject(AppStateService);
  private readonly notify = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly serviceId = signal<string | null>(this.route.snapshot.paramMap.get('id'));
  readonly isEdit = computed(() => this.serviceId() !== null);
  readonly isAdmin = computed(() => this.appState.isAdmin());
  readonly saving = signal(false);
  readonly criticalChanged = signal(false);

  // Valores originais dos campos críticos (para detectar alteração na edição).
  private originalCritical: {
    creditCost?: number;
    defaultPayoutCents?: number;
    maxRevisions?: number;
    maxDurationSeconds?: number | null;
  } = {};

  readonly form = this.fb.group({
    name: ['', Validators.required],
    description: [''],
    professionalRole: ['VOICE_ACTOR' as ProfessionalRole, Validators.required],
    creditCost: [1, [Validators.required, Validators.min(1)]],
    defaultPayoutCents: [100, [Validators.required, Validators.min(1)]],
    maxRevisions: [2, [Validators.required, Validators.min(0)]],
    maxDurationSeconds: [40 as number | null, [Validators.min(1)]],
  });

  constructor() {
    const id = this.serviceId();
    if (id) {
      this.form.controls.professionalRole.disable();
      this.catalog
        .getById(id)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (svc) => {
            this.form.patchValue({
              name: svc.name,
              description: svc.description ?? '',
              professionalRole: svc.professionalRole,
              creditCost: svc.creditCost,
              defaultPayoutCents: svc.defaultPayoutCents,
              maxRevisions: svc.maxRevisions,
              maxDurationSeconds: svc.maxDurationSeconds ?? null,
            });
            this.originalCritical = {
              creditCost: svc.creditCost,
              defaultPayoutCents: svc.defaultPayoutCents,
              maxRevisions: svc.maxRevisions,
              maxDurationSeconds: svc.maxDurationSeconds,
            };
          },
          error: (err) => this.notify.error(err.message ?? 'Erro ao carregar serviço'),
        });

      // Detecta alteração de campos críticos para exibir o aviso de impacto.
      this.form.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((v) => {
        const changed =
          v.creditCost !== this.originalCritical.creditCost ||
          v.defaultPayoutCents !== this.originalCritical.defaultPayoutCents ||
          v.maxRevisions !== this.originalCritical.maxRevisions ||
          v.maxDurationSeconds !== this.originalCritical.maxDurationSeconds;
        this.criticalChanged.set(changed);
      });
    }
  }

  submit(): void {
    if (this.form.invalid || this.saving()) return;
    this.saving.set(true);
    const raw = this.form.getRawValue();

    if (this.isEdit()) {
      const dto: UpdateServiceDto = {
        name: raw.name!,
        description: raw.description ?? undefined,
        creditCost: raw.creditCost!,
        defaultPayoutCents: raw.defaultPayoutCents!,
        maxRevisions: raw.maxRevisions!,
        maxDurationSeconds:
          raw.professionalRole === 'VOICE_ACTOR'
            ? (raw.maxDurationSeconds ?? undefined)
            : undefined,
      };
      this.catalog.update(this.serviceId()!, dto).subscribe({
        next: () => this.onSaved('Serviço atualizado.'),
        error: (err) => this.onError(err),
      });
    } else {
      // ADMIN cria GLOBAL; RESELLER cria PARTICULAR (escopo inferido pela API).
      const scope: ServiceScope | undefined = this.isAdmin() ? 'GLOBAL' : undefined;
      const dto: CreateServiceDto = {
        name: raw.name!,
        description: raw.description ?? undefined,
        professionalRole: raw.professionalRole!,
        scope,
        creditCost: raw.creditCost!,
        defaultPayoutCents: raw.defaultPayoutCents!,
        maxRevisions: raw.maxRevisions!,
        maxDurationSeconds:
          raw.professionalRole === 'VOICE_ACTOR'
            ? (raw.maxDurationSeconds ?? undefined)
            : undefined,
      };
      this.catalog.create(dto).subscribe({
        next: () => this.onSaved('Serviço criado.'),
        error: (err) => this.onError(err),
      });
    }
  }

  private onSaved(message: string): void {
    this.saving.set(false);
    this.notify.success(message);
    this.router.navigate(['/admin/services']);
  }

  private onError(err: { message?: string }): void {
    this.saving.set(false);
    this.notify.error(err.message ?? 'Erro ao salvar serviço');
  }

  cancel(): void {
    this.router.navigate(['/admin/services']);
  }
}
