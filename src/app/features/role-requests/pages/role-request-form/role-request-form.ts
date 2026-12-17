import { LucideDynamicIcon, LucideShoppingCart, LucideMic, LucideBuilding2, LucideClapperboard } from '@lucide/angular';
import { ApiService } from '../../../../core/services/api';
import { AccessPolicyService } from '../../../../core/services/access-policy';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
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
  imports: [LucideDynamicIcon, ReactiveFormsModule, RouterLink],
  template: `
    <div class="mx-auto max-w-3xl p-6 space-y-6">
      <header>
        <h1 class="text-3xl font-bold text-neutral-900 dark:text-white">
          Solicitar mudança de papel
        </h1>
        <p class="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
          Escolha como deseja usar a 123VOZ.
        </p>
      </header>

      @if (!isEligible()) {
        <div
          class="rounded-xl bg-red-50 p-6 ring-1 ring-red-200 dark:bg-red-900/20 dark:ring-red-800"
        >
          <h2 class="text-lg font-semibold text-red-700 dark:text-red-400">Ação não disponível</h2>
          <p class="mt-2 text-sm text-red-600 dark:text-red-300">
            Apenas usuários cadastrados diretamente no SaaS podem solicitar mudança de papel.
          </p>
          <a
            routerLink="/admin/role-requests/my"
            class="mt-4 inline-block text-sm font-semibold text-red-700 hover:underline dark:text-red-400"
          >
            ← Minhas solicitações
          </a>
        </div>
      } @else {
        <form
          [formGroup]="form"
          (ngSubmit)="submit()"
          class="rounded-xl bg-white p-6 shadow-sm ring-1 ring-neutral-200 space-y-6 dark:bg-neutral-800 dark:ring-neutral-700"
        >
          <!-- Seleção de papel -->
          <div>
            <label class="block text-sm font-semibold text-neutral-900 dark:text-white mb-3">
              Qual papel deseja assumir?
            </label>
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              @for (option of roleOptions; track option.id) {
                <label
                  class="flex cursor-pointer flex-col rounded-lg border-2 p-4 transition focus-within:ring-2 focus-within:ring-brand"
                  [class.border-violet-500]="selectedRole() === option.id"
                  [class.border-neutral-200]="selectedRole() !== option.id"
                  [class.dark:border-neutral-700]="selectedRole() !== option.id"
                >
                  <input
                    type="radio"
                    formControlName="requestedRole"
                    [value]="option.id"
                    class="sr-only"
                  />
                  <svg [lucideIcon]="option.icon" class="size-6" aria-hidden="true"></svg>
                  <span class="mt-2 font-semibold text-neutral-900 dark:text-white">{{
                    option.label
                  }}</span>
                  <span class="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{{
                    option.description
                  }}</span>
                </label>
              }
            </div>
          </div>

          @if (selectedRole() === 'CLIENT') {
            <p class="text-sm text-muted" role="status">
              @if (clientAvailable() === null) {
                Verificando disponibilidade…
              } @else if (!clientAvailable()) {
                O cadastro de clientes está indisponível no momento.
                <button type="button" class="underline" (click)="checkAvailability()">
                  Verificar novamente
                </button>
              } @else {
                Ao ativar seu perfil, você será vinculado à revenda padrão e poderá fazer pedidos.
                Não é necessário enviar justificativa nem aguardar aprovação.
              }
            </p>
          } @else {
            <!-- Justificativa -->
            <div>
              <label class="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                Justificativa <span class="text-red-500">*</span>
              </label>
              <textarea
                formControlName="justification"
                rows="4"
                placeholder="Conte por que você quer atuar nesse papel (mínimo 20 caracteres)"
                class="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-neutral-900 placeholder-neutral-400 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-violet-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
              ></textarea>
              @if (form.get('justification')?.invalid && form.get('justification')?.touched) {
                <p class="mt-1 text-xs text-red-500">Mínimo 20 caracteres.</p>
              }
            </div>
          }
          <!-- Campos para VOICE_ACTOR -->
          @if (selectedRole() === 'VOICE_ACTOR') {
            <fieldset
              class="space-y-4 rounded-lg border border-neutral-200 p-4 dark:border-neutral-700"
            >
              <legend class="px-2 text-sm font-semibold text-violet-700 dark:text-violet-400">
                Dados de locutor
              </legend>

              <div>
                <label
                  class="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2"
                >
                  Estilos de voz que domina
                </label>
                <div class="grid min-[26rem]:grid-cols-2 gap-2 sm:grid-cols-3">
                  @for (style of voiceStylesList; track style.id) {
                    <label
                      class="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-neutral-200 px-3 py-2 text-sm transition hover:border-violet-300 dark:border-neutral-700"
                    >
                      <input
                        type="checkbox"
                        [checked]="voiceStyles().includes(style.id)"
                        (change)="toggleStyle(style.id)"
                        class="h-4 w-4 rounded text-violet-600 focus:ring-violet-500"
                      />
                      <span class="text-neutral-700 dark:text-neutral-300">{{ style.label }}</span>
                    </label>
                  }
                </div>
              </div>

              <div>
                <label
                  class="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2"
                >
                  Notas de portfólio
                </label>
                <textarea
                  formControlName="portfolioNotes"
                  rows="3"
                  placeholder="Conte sobre sua experiência, clientes, formação..."
                  class="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-violet-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
                ></textarea>
              </div>

              <div
                class="rounded-lg bg-neutral-100 p-3 text-sm text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400"
              >
                <button
                  type="button"
                  disabled
                  class="cursor-not-allowed opacity-60 inline-flex items-center gap-2 rounded-lg bg-neutral-300 px-4 py-2 text-xs font-semibold text-neutral-700 dark:bg-neutral-700 dark:text-neutral-300"
                >
                  📎 Enviar arquivos de áudio
                </button>
                <span class="ml-2">Em breve</span>
              </div>
            </fieldset>
          }

          <!-- Campos para RESELLER -->
          @if (selectedRole() === 'RESELLER') {
            <fieldset
              class="space-y-4 rounded-lg border border-neutral-200 p-4 dark:border-neutral-700"
            >
              <legend class="px-2 text-sm font-semibold text-violet-700 dark:text-violet-400">
                Dados de revendedor
              </legend>

              <div>
                <label
                  class="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2"
                >
                  Nome da empresa <span class="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  formControlName="companyName"
                  placeholder="Razão social ou nome fantasia"
                  class="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-violet-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
                />
                @if (form.get('companyName')?.invalid && form.get('companyName')?.touched) {
                  <p class="mt-1 text-xs text-red-500">Nome da empresa é obrigatório.</p>
                }
              </div>
            </fieldset>
          }

          <!-- Campos para PRODUCER -->
          @if (selectedRole() === 'PRODUCER') {
            <fieldset
              class="space-y-4 rounded-lg border border-neutral-200 p-4 dark:border-neutral-700"
            >
              <legend class="px-2 text-sm font-semibold text-violet-700 dark:text-violet-400">
                Dados de produtor
              </legend>

              <div>
                <label
                  class="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2"
                >
                  Especialidade <span class="text-red-500">*</span>
                </label>
                <select
                  formControlName="specialty"
                  class="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-violet-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
                >
                  <option value="">Selecione...</option>
                  @for (specialty of specialtiesList; track specialty.id) {
                    <option [value]="specialty.id">{{ specialty.label }}</option>
                  }
                </select>
                @if (form.get('specialty')?.invalid && form.get('specialty')?.touched) {
                  <p class="mt-1 text-xs text-red-500">Selecione a especialidade.</p>
                }
              </div>
            </fieldset>
          }

          <!-- Erro -->
          @if (error()) {
            <div
              class="rounded-lg bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200 dark:bg-red-900/20 dark:text-red-400 dark:ring-red-800"
            >
              ⚠️ {{ error() }}
            </div>
          }

          <!-- Botões -->
          <div
            class="flex flex-col-reverse items-stretch gap-3 pt-4 text-center sm:flex-row sm:flex-wrap sm:items-center sm:justify-end border-t border-neutral-200 dark:border-neutral-700"
          >
            <a
              routerLink="/admin/role-requests/my"
              class="rounded-lg px-4 py-2 text-sm font-semibold text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-700"
            >
              Cancelar
            </a>
            @if (blocked()) {
              <p role="status">
                {{
                  policy.pending().includes('email')
                    ? 'Confirme seu e-mail para continuar.'
                    : 'Esta ação não está disponível para sua conta.'
                }}
              </p>
            }
            <button
              type="submit"
              [disabled]="
                form.invalid ||
                loading() ||
                blocked() ||
                (selectedRole() === 'CLIENT' && !clientAvailable())
              "
              class="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              @if (loading()) {
                <span
                  class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
                ></span>
                Enviando...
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

  protected readonly loading = signal(false);
  protected readonly error = signal<string | undefined>(undefined);
  protected readonly voiceStyles = signal<string[]>([]);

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
