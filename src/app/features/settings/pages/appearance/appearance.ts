import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AppStateService } from '../../../../core/services/app-state';
import { AuthService } from '../../../../core/services/auth';
import { UiCardComponent } from '../../../../shared/ui/card/ui-card';
import {
  LucideCircleCheck,
} from '@lucide/angular';

@Component({
  selector: 'app-settings-appearance',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, UiCardComponent, LucideCircleCheck],
  template: `
    <div class="p-6 space-y-6">
      <!-- Aparência -->
      <ui-card title="Aparência">
        <div class="flex items-center justify-between">
          <div>
            <p class="font-medium text-foreground">Tema escuro</p>
            <p class="text-sm text-muted">Alterar entre tema claro e escuro.</p>
          </div>
          <button type="button" class="btn-secondary" (click)="appState.toggleTheme()">
            {{ appState.theme() === 'dark' ? 'Desligar' : 'Ligar' }}
          </button>
        </div>
      </ui-card>

      <!-- Alterar senha -->
      <ui-card title="Alterar senha">
        <form [formGroup]="form" (ngSubmit)="changePassword()" class="space-y-4 max-w-sm">
          <div>
            <label class="mb-1 block text-sm font-medium text-foreground">
              Senha atual
            </label>
            <input
              [type]="showPwd() ? 'text' : 'password'"
              formControlName="currentPassword"
              class="form-input w-full"
              placeholder="••••••••"
              autocomplete="current-password"
            />
          </div>

          <div>
            <label class="mb-1 block text-sm font-medium text-foreground">
              Nova senha
            </label>
            <input
              [type]="showPwd() ? 'text' : 'password'"
              formControlName="newPassword"
              class="form-input w-full"
              placeholder="Mínimo 8 caracteres"
              autocomplete="new-password"
            />
            @if (form.get('newPassword')?.invalid && form.get('newPassword')?.touched) {
              <p class="mt-1 text-xs text-danger">Mínimo 8 caracteres</p>
            }
          </div>

          <div>
            <label class="mb-1 block text-sm font-medium text-foreground">
              Confirmar nova senha
            </label>
            <input
              [type]="showPwd() ? 'text' : 'password'"
              formControlName="confirmNewPassword"
              class="form-input w-full"
              placeholder="Repita a nova senha"
              autocomplete="new-password"
            />
            @if (form.errors?.['mismatch'] && form.get('confirmNewPassword')?.touched) {
              <p class="mt-1 text-xs text-danger">As senhas não coincidem</p>
            }
          </div>

          <label class="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              (change)="showPwd.set($any($event.target).checked)"
              class="h-4 w-4 rounded border-border accent-brand"
            />
            <span class="text-sm text-muted">Mostrar senhas</span>
          </label>

          @if (pwdError()) {
            <div
              class="rounded-lg border border-danger/30 bg-danger-subtle px-3 py-2 text-sm text-danger"
            >
              {{ pwdError() }}
            </div>
          }
          @if (pwdSuccess()) {
            <p class="alert alert-success" role="status">
<svg lucideCircleCheck class="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true"></svg>
<span>Senha alterada. Faça login novamente.</span>
</p>
          }

          <div class="flex justify-end">
            <div>
              <label for="password-change-code" class="form-label">Código MFA (se ativado)</label>
              <input
                id="password-change-code"
                class="form-input"
                inputmode="numeric"
                autocomplete="one-time-code"
                maxlength="6"
                formControlName="code"
              />
            </div>
            <button type="submit" class="btn-primary" [disabled]="form.invalid || pwdLoading()">
              {{ pwdLoading() ? 'Salvando...' : 'Alterar senha' }}
            </button>
          </div>
        </form>
      </ui-card>
    </div>
  `,
})
export class SettingsAppearanceComponent {
  protected readonly appState = inject(AppStateService);
  private readonly authService = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly showPwd = signal(false);
  readonly pwdLoading = signal(false);
  readonly pwdError = signal<string | null>(null);
  readonly pwdSuccess = signal(false);

  readonly form = this.fb.nonNullable.group(
    {
      code: ['', Validators.pattern(/^\d{6}$/)],
      currentPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, Validators.minLength(8)]],
      confirmNewPassword: ['', Validators.required],
    },
    {
      validators: (g) =>
        g.get('newPassword')?.value === g.get('confirmNewPassword')?.value
          ? null
          : { mismatch: true },
    },
  );

  changePassword(): void {
    if (this.form.invalid) return;
    const { currentPassword, newPassword, confirmNewPassword, code } = this.form.getRawValue();
    this.pwdLoading.set(true);
    this.pwdError.set(null);
    this.pwdSuccess.set(false);

    this.authService
      .changePassword(currentPassword, newPassword, confirmNewPassword, code || undefined)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.pwdLoading.set(false);
          this.pwdSuccess.set(true);
          this.form.reset();
          // Sessão invalidada — limpar tokens locais após breve delay
          setTimeout(() => this.authService.clearSession(), 3000);
        },
        error: (err: Error) => {
          this.pwdLoading.set(false);
          this.pwdError.set(err.message ?? 'Senha atual incorreta.');
        },
      });
  }
}
