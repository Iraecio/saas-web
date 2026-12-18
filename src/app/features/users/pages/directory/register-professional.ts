import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ProfessionalService } from '../../../professionals/services/professional';
import { NotificationService } from '../../../../core/services/notification';
import { UiLoaderComponent } from '../../../../shared/ui/loader/ui-loader';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { UiModalComponent } from '../../../../shared/ui/dialog/dialog';
@Component({
  selector: 'app-register-professional',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, UiModalComponent, UiLoaderComponent],
  template: `
    <button type="button" class="btn-primary min-h-11" (click)="createOpen.set(true)">
      Cadastrar profissional
    </button>
    <ui-modal
      [open]="createOpen()"
      title="Cadastrar profissional particular"
      description="O profissional atende só a sua revenda."
      (closed)="closeCreate()"
    >
      <form
        id="create-professional-form"
        class="space-y-4"
        [formGroup]="createForm"
        (ngSubmit)="createProfessional()"
      >
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="cp-role" class="form-label">Tipo</label>
            <select id="cp-role" class="form-input" formControlName="role">
              <option value="VOICE_ACTOR">Locutor(a)</option>
              <option value="PRODUCER">Produtor(a)</option>
            </select>
          </div>
          <div>
            <label for="cp-name" class="form-label">Nome</label>
            <input id="cp-name" class="form-input" formControlName="name" autocomplete="name" />
          </div>
        </div>
        <div>
          <label for="cp-email" class="form-label">E-mail de acesso</label>
          <input
            id="cp-email"
            class="form-input"
            type="email"
            formControlName="email"
            autocomplete="email"
          />
        </div>
        <div>
          <label for="cp-password" class="form-label">Senha inicial</label>
          <input
            id="cp-password"
            class="form-input"
            type="password"
            formControlName="password"
            autocomplete="new-password"
            aria-describedby="cp-password-help"
          />
          <p id="cp-password-help" class="form-hint">
            Use pelo menos 8 caracteres e compartilhe a senha por um canal seguro.
          </p>
        </div>
        <div>
          <label for="cp-summary" class="form-label">
            Resumo <span class="font-normal text-muted">(opcional)</span>
          </label>
          <textarea
            id="cp-summary"
            class="form-input min-h-24 resize-y"
            formControlName="summary"
            placeholder="Especialidade, experiência ou estrutura disponível"
          ></textarea>
        </div>
        @if (createError()) {
          <p role="alert" class="alert alert-danger">{{ createError() }}</p>
        }
      </form>
      <footer uiModalFooter class="ui-dialog__footer">
        <button type="button" class="btn-ghost" (click)="closeCreate()">Cancelar</button>
        <button
          type="submit"
          form="create-professional-form"
          class="btn-primary"
          [disabled]="createForm.invalid || creating()"
          [attr.aria-busy]="creating() || null"
        >
          @if (creating()) {
            <ui-loader size="sm" />
            Cadastrando…
          } @else {
            Cadastrar profissional
          }
        </button>
      </footer>
    </ui-modal>
  `,
})
export class RegisterProfessional {
  private readonly svc = inject(ProfessionalService);
  private readonly notify = inject(NotificationService);
  private readonly router = inject(Router);
  readonly createOpen = signal(false);
  readonly creating = signal(false);
  readonly createError = signal('');
  readonly createForm = new FormGroup({
    role: new FormControl<'VOICE_ACTOR' | 'PRODUCER'>('VOICE_ACTOR', { nonNullable: true }),
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(8)],
    }),
    summary: new FormControl('', { nonNullable: true }),
  });

  createProfessional(): void {
    this.createForm.markAllAsTouched();
    if (this.createForm.invalid || this.creating()) return;
    this.creating.set(true);
    this.createError.set('');
    const value = this.createForm.getRawValue();
    this.svc
      .createPrivateProfessional({
        ...value,
        name: value.name.trim(),
        email: value.email.trim().toLowerCase(),
        summary: value.summary.trim() || undefined,
      })
      .subscribe({
        next: ({ id, emailSent, confirmationRequired }) => {
          this.creating.set(false);
          this.closeCreate();
          if (confirmationRequired && !emailSent)
            this.notify.warning(
              'Cadastro criado, mas o envio da confirmação falhou. Reenvie pelo cadastro da conta.',
            );
          else
            this.notify.success(
              confirmationRequired
                ? 'Cadastro criado. Envio solicitado. O profissional precisa confirmar o e-mail para entrar.'
                : 'Profissional cadastrado e vinculado à sua revenda.',
            );
          void this.router.navigate(['/admin/users', id]);
        },
        error: (err) => {
          this.creating.set(false);
          this.createError.set(err.message ?? 'Não foi possível cadastrar o profissional.');
        },
      });
  }

  closeCreate(): void {
    if (this.creating()) return;
    this.createOpen.set(false);
    this.createError.set('');
    this.createForm.reset({
      role: 'VOICE_ACTOR',
      name: '',
      email: '',
      password: '',
      summary: '',
    });
  }
}
