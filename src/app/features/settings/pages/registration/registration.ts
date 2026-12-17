import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { ApiService } from '../../../../core/services/api';

interface Settings {
  resellerId: string | null;
  resellers: { id: string; companyName: string | null; owner: { email: string } }[];
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="max-w-2xl space-y-4 p-6">
      <h2 class="text-xl font-bold">Revenda padrão</h2>
      <p class="text-sm text-muted">
        Quem escolher “Cliente” ao se cadastrar no site principal será vinculado a esta revenda. A
        alteração não transfere contas existentes.
      </p>
      @if (settings(); as data) {
        <label class="form-label" for="default-reseller">Receber novos clientes</label>
        <select
          id="default-reseller"
          class="form-input"
          [value]="selected()"
          [disabled]="busy()"
          (change)="selected.set($any($event.target).value); message.set('')"
        >
          <option value="">Desativar opção de cliente</option>
          @for (item of data.resellers; track item.id) {
            <option [value]="item.id">
              {{ item.companyName || 'Revenda' }} · {{ item.owner.email }}
            </option>
          }
        </select>
        @if (unavailable()) {
          <p role="alert">
            A revenda anterior não está disponível. Escolha outra ou desative a opção.
          </p>
        }
        <button
          type="button"
          class="btn-primary"
          [disabled]="busy() || selected() === (data.resellerId ?? '')"
          (click)="save()"
        >
          Salvar alteração
        </button>
      } @else if (!busy()) {
        <button class="btn-secondary" (click)="load()">Tentar novamente</button>
      }
      @if (busy()) {
        <p role="status">Aguarde…</p>
      }
      <p role="status">{{ message() }}</p>
    </section>
  `,
})
export class RegistrationSettingsPage {
  private readonly api = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);
  readonly settings = signal<Settings | null>(null);
  readonly busy = signal(false);
  readonly message = signal('');
  readonly selected = signal('');
  readonly unavailable = signal(false);

  constructor() {
    this.load();
  }

  load() {
    this.busy.set(true);
    this.message.set('');
    this.api
      .get<Settings>('/registration-policy')
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: (data) => {
          this.settings.set(data);
          this.unavailable.set(
            !!data.resellerId && !data.resellers.some((item) => item.id === data.resellerId),
          );
          this.selected.set(this.unavailable() ? '' : (data.resellerId ?? ''));
        },
        error: (error) => this.message.set(error.message),
      });
  }

  save() {
    const data = this.settings();
    if (!data || this.busy()) return;
    this.busy.set(true);
    const resellerId = this.selected() || null;
    this.api
      .put('/registration-policy', { resellerId })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.settings.set({ ...data, resellerId });
          this.unavailable.set(false);
          this.message.set('Configuração salva.');
        },
        error: (error) => this.message.set(error.message),
      });
  }
}
