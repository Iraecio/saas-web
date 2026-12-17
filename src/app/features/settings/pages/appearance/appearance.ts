import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AppStateService } from '../../../../core/services/app-state';
import { AuthService } from '../../../../core/services/auth';
import { UiCardComponent } from '../../../../shared/ui/card/ui-card';
import { LucideCircleCheck } from '@lucide/angular';
import { UiLoaderComponent } from '../../../../shared/ui/loader/ui-loader';

@Component({
  selector: 'app-settings-appearance',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, UiCardComponent, UiLoaderComponent, LucideCircleCheck],
  template: `
    <div class="page-root max-w-3xl space-y-6 p-6">
      <ui-card title="Aparência">
        <div class="flex items-center justify-between gap-4">
          <div id="theme-label">
            <p class="font-medium text-foreground">Tema escuro</p>
            <p class="text-sm text-muted">Alterna entre o tema claro e o escuro neste navegador.</p>
          </div>
          <button
            type="button"
            role="switch"
            class="switch"
            aria-labelledby="theme-label"
            [attr.aria-checked]="appState.theme() === 'dark'"
            (click)="appState.toggleTheme()"
          >
            <span class="switch__thumb" aria-hidden="true"></span>
          </button>
        </div>
      </ui-card>

      <ui-card title="Alterar senha">
        <form
          [formGroup]="form"
          (ngSubmit)="changePassword()"
          class="max-w-sm space-y-4"
          novalidate
        >
          <div>
            <label for="pwd-current" class="form-label">Senha atual</label>
            <input
              id="pwd-current"
              [type]="showPwd() ? 'text' : 'password'"
              formControlName="currentPassword"
              class="form-input"
              autocomplete="current-password"
            />
          </div>

          <div>
            <label for="pwd-new" class="form-label">Nova senha</label>
            <input
              id="pwd-new"
              [type]="showPwd() ? 'text' : 'password'"
              formControlName="newPassword"
              class="form-input"
              autocomplete="new-password"
              aria-describedby="pwd-new-hint"
            />
            @if (form.controls.newPassword.invalid && form.controls.newPassword.touched) {
              <p id="pwd-new-hint" class="form-error">Use pelo menos 8 caracteres.</p>
            } @else {
              <p id="pwd-new-hint" class="form-hint">Mínimo de 8 caracteres.</p>
            }
          </div>

          <div>
            <label for="pwd-confirm" class="form-label">Confirmar nova senha</label>
            <input
              id="pwd-confirm"
              [type]="showPwd() ? 'text' : 'password'"
              formControlName="confirmNewPassword"
              class="form-input"
              autocomplete="new-password"
            />
            @if (form.errors?.['mismatch'] && form.controls.confirmNewPassword.touched) {
              <p class="form-error">As senhas não coincidem.</p>
            }
          </div>

          <div>
            <label for="password-change-code" class="form-label">
              Código MFA <span class="font-normal text-muted">(se ativado)</span>
            </label>
            <input
              id="password-change-code"
              class="form-input w-36 tabular-nums tracking-[0.2em]"
              inputmode="numeric"
              autocomplete="one-time-code"
              maxlength="6"
              formControlName="code"
            />
            @if (form.controls.code.invalid && form.controls.code.touched) {
              <p class="form-error">O código tem 6 dígitos.</p>
            }
          </div>

          <label class="flex cursor-pointer items-center gap-2 select-none">
            <input
              type="checkbox"
              class="size-4"
              [checked]="showPwd()"
              (change)="showPwd.set($any($event.target).checked)"
            />
            <span class="text-sm text-muted">Mostrar senhas</span>
          </label>

          @if (pwdError()) {
            <p class="alert alert-danger" role="alert">{{ pwdError() }}</p>
          }
          @if (pwdSuccess()) {
            <p class="alert alert-success" role="status">
              <svg
                lucideCircleCheck
                class="mt-0.5 size-4 shrink-0 text-success"
                aria-hidden="true"
              ></svg>
              <span>Senha alterada. Você vai precisar entrar de novo.</span>
            </p>
          }

          <div class="flex justify-end border-t border-border pt-4">
            <button
              type="submit"
              class="btn-primary"
              [disabled]="pwdLoading()"
              [attr.aria-busy]="pwdLoading() || null"
            >
              @if (pwdLoading()) {
                <ui-loader size="sm" />
                Salvando…
              } @else {
                Alterar senha
              }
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
    if (this.pwdLoading()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      const first = (
        ['currentPassword', 'newPassword', 'confirmNewPassword', 'code'] as const
      ).find((name) => this.form.controls[name].invalid);
      const ids = {
        currentPassword: 'pwd-current',
        newPassword: 'pwd-new',
        confirmNewPassword: 'pwd-confirm',
        code: 'password-change-code',
      };
      document.getElementById(first ? ids[first] : 'pwd-confirm')?.focus();
      return;
    }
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
