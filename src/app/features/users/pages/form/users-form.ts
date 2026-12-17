import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { UiCardComponent } from '../../../../shared/ui/card/ui-card';
import { LucideArrowLeft } from '@lucide/angular';

@Component({
  selector: 'app-users-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, UiCardComponent, LucideArrowLeft],
  template: `
    <div class="p-6">
      <header class="mb-6">
        <a routerLink=".." class="back-link"
          ><svg lucideArrowLeft class="size-4" aria-hidden="true"></svg>Voltar</a
        >
        <h1 class="mt-2 text-3xl font-bold text-foreground">Novo usuário</h1>
      </header>

      <ui-card>
        <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
          <div>
            <label for="user-form-name" class="mb-1 block text-sm font-medium text-foreground">
              Nome
            </label>
            <input id="user-form-name" type="text" class="form-input" formControlName="name" />
          </div>

          <div>
            <label for="user-form-email" class="mb-1 block text-sm font-medium text-foreground">
              Email
            </label>
            <input id="user-form-email" type="email" class="form-input" formControlName="email" />
          </div>

          <div>
            <label for="user-form-role" class="mb-1 block text-sm font-medium text-foreground">
              Função
            </label>
            <select id="user-form-role" class="form-input" formControlName="role">
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          @if (userId()) {
            <div class="pt-2 border-t border-border">
              <a
                [routerLink]="['..', userId(), 'permissions']"
                class="inline-flex items-center gap-1.5 text-sm text-brand hover:text-brand-hover transition-colors"
              >
                <svg
                  class="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke-width="1.5"
                  stroke="currentColor"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.955 11.955 0 01 3 10.5c0 5.539 3.582 10.28 8.55 11.84a.75.75 0 00.45 0c4.968-1.56 8.55-6.301 8.55-11.84 0-1.592-.304-3.116-.855-4.514L12 5.964z"
                  />
                </svg>
                Gerenciar Permissões
              </a>
            </div>
          }

          <div class="flex justify-end gap-3">
            <a routerLink=".." class="btn-secondary">Cancelar</a>
            <button type="submit" class="btn-primary" [disabled]="form.invalid">
              Criar usuário
            </button>
          </div>
        </form>
      </ui-card>
    </div>
  `,
})
export class UsersFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly userId = signal('');

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    role: ['user' as 'user' | 'admin', Validators.required],
  });

  constructor() {
    this.userId.set(this.route.snapshot.paramMap.get('id') ?? '');
  }

  submit(): void {
    if (this.form.invalid) return;
    console.log('criar usuário', this.form.value);
    this.router.navigate(['/admin/users']);
  }
}
