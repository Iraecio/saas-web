import {
  LucideArrowLeft,
  LucideBuilding2,
  LucideClapperboard,
  LucideDynamicIcon,
  LucideMic,
  LucidePaperclip,
  LucideShoppingCart,
  LucideTriangleAlert,
} from '@lucide/angular';
import { UiLoaderComponent } from '../../../../shared/ui/loader/ui-loader';
import { UiPageHeaderComponent } from '../../../../shared/ui/page-header/ui-page-header';
import { ApiService } from '../../../../core/services/api';
import { AccessPolicyService } from '../../../../core/services/access-policy';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AppStateService } from '../../../../core/services/app-state';
import { CreateRoleRequestDto, RequestableRole } from '../../../../core/models/role-request.model';
import { RoleRequestService } from '../../services/role-request';

type RoleChoice = RequestableRole | 'CLIENT';

const VOICE_STYLES = [
  { id: 'impacto', label: 'Impacto' },
  { id: 'jovem', label: 'Jovem' },
  { id: 'padrao', label: 'Padrão' },
  { id: 'narracao', label: 'Narração' },
  { id: 'comercial', label: 'Comercial' },
  { id: 'institucional', label: 'Institucional' },
] as const;

const SPECIALTIES = [
  { id: 'audio', label: 'Áudio' },
  { id: 'video', label: 'Vídeo' },
  { id: 'ambos', label: 'Áudio e Vídeo' },
] as const;

@Component({
  selector: 'app-role-request-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    LucideDynamicIcon,
    ReactiveFormsModule,
    RouterLink,
    UiLoaderComponent,
    UiPageHeaderComponent,
  ],
  template: `
    <div class="page-root mx-auto max-w-3xl space-y-6 p-6">
      <ui-page-header
        title="Solicitar mudança de papel"
        description="Escolha como deseja usar a 123VOZ."
      />

      @if (!isEligible()) {
        <div class="alert alert-warning" role="status">
          <svg
            [lucideIcon]="icons.alert"
            class="mt-0.5 size-4 shrink-0 text-warning"
            aria-hidden="true"
          ></svg>
          <div>
            <p class="font-semibold">Ação não disponível</p>
            <p class="mt-1 text-muted">
              Apenas usuários cadastrados diretamente no SaaS podem solicitar mudança de papel.
            </p>
            <a
              routerLink="/admin/role-requests/my"
              class="text-link mt-3 inline-flex items-center gap-1"
            >
              <svg [lucideIcon]="icons.back" class="size-4" aria-hidden="true"></svg>
              Minhas solicitações
            </a>
          </div>
        </div>
      } @else {
        <form [formGroup]="form" (ngSubmit)="submit()" class="card space-y-6" novalidate>
          <fieldset>
            <legend class="form-label mb-3">Qual papel deseja assumir?</legend>
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              @for (option of roleOptions; track option.id) {
                <label class="choice-option flex-col items-start gap-0 p-4">
                  <input
                    type="radio"
                    formControlName="requestedRole"
                    [value]="option.id"
                    class="sr-only"
                  />
                  <svg
                    [lucideIcon]="option.icon"
                    class="size-5 text-brand"
                    aria-hidden="true"
                  ></svg>
                  <span class="mt-2 font-semibold text-foreground">{{ option.label }}</span>
                  <span class="mt-1 text-xs text-muted">{{ option.description }}</span>
                </label>
              }
            </div>
          </fieldset>

          @if (selectedRole() === 'CLIENT') {
            <p class="text-sm text-muted" role="status">
              @if (clientAvailable() === null) {
                Verificando disponibilidade…
              } @else if (!clientAvailable()) {
                O cadastro de clientes está indisponível no momento.
                <button type="button" class="btn-link" (click)="checkAvailability()">
                  Verificar novamente
                </button>
              } @else {
                Ao ativar seu perfil, você será vinculado à revenda padrão e poderá fazer pedidos.
                Não é necessário enviar justificativa nem aguardar aprovação.
              }
            </p>
          } @else {
            <div>
              <label for="rr-justification" class="form-label">
                Justificativa <span class="text-danger" aria-hidden="true">*</span>
              </label>
              <textarea
                id="rr-justification"
                formControlName="justification"
                rows="4"
                required
                aria-describedby="rr-justification-hint"
                placeholder="Conte por que você quer atuar nesse papel"
                class="form-input"
              ></textarea>
              @if (form.controls.justification.invalid && form.controls.justification.touched) {
                <p id="rr-justification-hint" class="form-error">
                  Escreva pelo menos 20 caracteres.
                </p>
              } @else {
                <p id="rr-justification-hint" class="form-hint">Mínimo de 20 caracteres.</p>
              }
            </div>
          }

          @if (selectedRole() === 'VOICE_ACTOR') {
            <fieldset class="space-y-4 border-t border-border pt-5">
              <legend class="eyebrow">Dados de locutor</legend>

              <fieldset>
                <legend class="form-label">Estilos de voz que domina</legend>
                <div class="grid gap-2 min-[26rem]:grid-cols-2 sm:grid-cols-3">
                  @for (style of voiceStylesList; track style.id) {
                    <label class="choice-option">
                      <input
                        type="checkbox"
                        [checked]="voiceStyles().includes(style.id)"
                        (change)="toggleStyle(style.id)"
                        class="size-4"
                      />
                      <span class="text-foreground">{{ style.label }}</span>
                    </label>
                  }
                </div>
              </fieldset>

              <div>
                <label for="rr-portfolio" class="form-label">Notas de portfólio</label>
                <textarea
                  id="rr-portfolio"
                  formControlName="portfolioNotes"
                  rows="3"
                  placeholder="Experiência, clientes, formação…"
                  class="form-input"
                ></textarea>
              </div>

              <p class="flex items-center gap-2 text-sm text-muted">
                <svg [lucideIcon]="icons.paperclip" class="size-4" aria-hidden="true"></svg>
                Envio de amostras de áudio chega em breve.
              </p>
            </fieldset>
          }

          @if (selectedRole() === 'RESELLER') {
            <fieldset class="space-y-4 border-t border-border pt-5">
              <legend class="eyebrow">Dados de revendedor</legend>
              <div>
                <label for="rr-company" class="form-label">
                  Nome da empresa <span class="text-danger" aria-hidden="true">*</span>
                </label>
                <input
                  id="rr-company"
                  type="text"
                  formControlName="companyName"
                  required
                  autocomplete="organization"
                  placeholder="Razão social ou nome fantasia"
                  class="form-input"
                />
                @if (form.controls.companyName.invalid && form.controls.companyName.touched) {
                  <p class="form-error">Informe o nome da empresa.</p>
                }
              </div>
            </fieldset>
          }

          @if (selectedRole() === 'PRODUCER') {
            <fieldset class="space-y-4 border-t border-border pt-5">
              <legend class="eyebrow">Dados de produtor</legend>
              <div>
                <label for="rr-specialty" class="form-label">
                  Especialidade <span class="text-danger" aria-hidden="true">*</span>
                </label>
                <select id="rr-specialty" formControlName="specialty" required class="form-input">
                  <option value="">Selecione…</option>
                  @for (specialty of specialtiesList; track specialty.id) {
                    <option [value]="specialty.id">{{ specialty.label }}</option>
                  }
                </select>
                @if (form.controls.specialty.invalid && form.controls.specialty.touched) {
                  <p class="form-error">Selecione a especialidade.</p>
                }
              </div>
            </fieldset>
          }

          @if (error()) {
            <p class="alert alert-danger" role="alert">
              <svg
                [lucideIcon]="icons.alert"
                class="mt-0.5 size-4 shrink-0 text-danger"
                aria-hidden="true"
              ></svg>
              {{ error() }}
            </p>
          }

          @if (blocked()) {
            <p class="text-sm text-muted" role="status">
              {{
                policy.pending().includes('email')
                  ? 'Confirme seu e-mail para continuar.'
                  : 'Esta ação não está disponível para sua conta.'
              }}
            </p>
          }

          <div
            class="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-end"
          >
            <a routerLink="/admin/role-requests/my" class="btn-ghost">Cancelar</a>
            <button
              type="submit"
              class="btn-primary"
              [disabled]="
                loading() || blocked() || (selectedRole() === 'CLIENT' && !clientAvailable())
              "
              [attr.aria-busy]="loading() || null"
            >
              @if (loading()) {
                <ui-loader size="sm" />
                Enviando…
              } @else {
                {{
                  selectedRole() === 'CLIENT' ? 'Ativar perfil de cliente' : 'Enviar solicitação'
                }}
              }
            </button>
          </div>
        </form>
      }
    </div>
  `,
})
export class RoleRequestFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  protected readonly policy = inject(AccessPolicyService);
  private readonly roleRequestService = inject(RoleRequestService);
  private readonly appState = inject(AppStateService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly loading = signal(false);
  protected readonly error = signal<string | undefined>(undefined);
  protected readonly voiceStyles = signal<string[]>([]);
  protected readonly icons = {
    alert: LucideTriangleAlert,
    back: LucideArrowLeft,
    paperclip: LucidePaperclip,
  };

  protected readonly isEligible = this.appState.isProfessionalApplicant;

  private readonly api = inject(ApiService);
  protected readonly clientAvailable = signal<boolean | null>(null);

  protected readonly roleOptions = [
    {
      id: 'CLIENT' as const,
      label: 'Cliente',
      icon: LucideShoppingCart,
      description: 'Faça pedidos de locução e produção',
    },
    {
      id: 'VOICE_ACTOR' as RequestableRole,
      label: 'Locutor',
      icon: LucideMic,
      description: 'Locuções, narrações e vinhetas',
    },
    {
      id: 'RESELLER' as RequestableRole,
      label: 'Revendedor',
      icon: LucideBuilding2,
      description: 'Gerencie clientes próprios',
    },
    {
      id: 'PRODUCER' as RequestableRole,
      label: 'Produtor',
      icon: LucideClapperboard,
      description: 'Produza áudio e vídeo',
    },
  ];

  protected readonly voiceStylesList = VOICE_STYLES;
  protected readonly specialtiesList = SPECIALTIES;

  protected readonly form = this.fb.nonNullable.group({
    requestedRole: ['VOICE_ACTOR' as RoleChoice, Validators.required],
    justification: [
      '',
      [Validators.required, Validators.minLength(20), Validators.maxLength(2000)],
    ],
    portfolioNotes: [''],
    companyName: [''],
    specialty: [''],
  });

  protected readonly selectedRole = signal<RoleChoice>('VOICE_ACTOR');

  constructor() {
    this.form.controls.requestedRole.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((role) => {
        this.error.set(undefined);
        this.selectedRole.set(role);
        if (role === 'CLIENT') this.checkAvailability();
        this.applyConditionalValidators(role);
      });
    this.applyConditionalValidators('VOICE_ACTOR');
  }

  protected toggleStyle(id: string): void {
    this.voiceStyles.update((current) =>
      current.includes(id) ? current.filter((s) => s !== id) : [...current, id],
    );
  }

  protected checkAvailability() {
    this.clientAvailable.set(null);
    this.api
      .get<{ clientChoice: boolean }>('/registration-policy/options')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => this.clientAvailable.set(result.clientChoice),
        error: () => this.clientAvailable.set(false),
      });
  }

  protected blocked() {
    return this.policy.blockedByPolicy(
      this.selectedRole() === 'CLIENT'
        ? 'RegistrationPolicyController.activateClient'
        : 'RoleRequestsController.create',
    );
  }

  private applyConditionalValidators(role: RoleChoice): void {
    const justification = this.form.controls.justification;
    if (role === 'CLIENT') justification.disable();
    else justification.enable();
    const company = this.form.controls.companyName;
    const specialty = this.form.controls.specialty;

    company.clearValidators();
    specialty.clearValidators();

    if (role === 'RESELLER') {
      company.setValidators([Validators.required, Validators.maxLength(200)]);
    }

    if (role === 'PRODUCER') {
      specialty.setValidators([Validators.required]);
    }

    company.updateValueAndValidity({ emitEvent: false });
    specialty.updateValueAndValidity({ emitEvent: false });
  }

  protected submit(): void {
    if (this.loading() || this.blocked() || !this.isEligible()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.focusFirstInvalid();
      return;
    }
    if (this.selectedRole() === 'CLIENT' && !this.clientAvailable()) return;
    this.loading.set(true);
    this.error.set(undefined);

    const value = this.form.getRawValue();
    if (value.requestedRole === 'CLIENT') {
      const user = this.appState.user()!;
      this.api
        .post<{ resellerId: string }>('/registration-policy/activate-client', {})
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: ({ resellerId }) => {
            this.appState.setUser({ ...user, resellerId });
            this.policy.refresh.next();
            void this.router.navigate(['/admin/dashboard/client'], { replaceUrl: true });
          },
          error: (err: Error) => {
            this.loading.set(false);
            this.error.set(this.extractMessage(err));
          },
        });
      return;
    }
    const dto: CreateRoleRequestDto = {
      requestedRole: value.requestedRole,
      justification: value.justification,
      portfolioNotes: value.portfolioNotes || undefined,
      companyName: value.requestedRole === 'RESELLER' ? value.companyName : undefined,
      specialty: value.specialty || undefined,
      voiceStyles: value.requestedRole === 'VOICE_ACTOR' ? this.voiceStyles() : undefined,
    };

    this.roleRequestService
      .create(dto)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.router.navigate(['/admin/role-requests/my']);
        },
        error: (err: HttpErrorResponse | Error) => {
          this.loading.set(false);
          this.error.set(this.extractMessage(err));
        },
      });
  }

  private focusFirstInvalid(): void {
    queueMicrotask(() =>
      this.host.nativeElement
        .querySelector<HTMLElement>('.ng-invalid:not(form):not(fieldset)')
        ?.focus(),
    );
  }

  private extractMessage(err: HttpErrorResponse | Error): string {
    if (err instanceof HttpErrorResponse) {
      const body = err.error as { message?: string; errors?: string[] } | null;
      if (body?.message) return body.message;
      if (body?.errors?.length) return body.errors.join(' · ');
      if (err.status === 409) return 'Você já tem uma solicitação pendente.';
      if (err.status === 403) return 'Você não pode solicitar mudança de papel.';
      if (err.status === 0) return 'Sem conexão com o servidor.';
      return `Erro ${err.status}`;
    }
    return err.message ?? 'Falha ao enviar solicitação';
  }
}
