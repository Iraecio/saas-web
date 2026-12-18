import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ProfessionalService } from '../../../professionals/services/professional';

@Component({
  selector: 'app-negotiation-policy',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="max-w-xl space-y-4 rounded-lg border border-border bg-surface p-5">
      <h2 class="text-lg">Renegociação de repasses</h2>
      <p class="text-muted">
        Defina a regra padrão para locutores e produtores. A permissão salva no cadastro de um
        profissional tem prioridade. Desativar não apaga o histórico nem cancela propostas
        pendentes.
      </p>
      @if (enabled() === null) {
        @if (error()) {
          <button type="button" class="btn-secondary" (click)="load()">Tentar novamente</button>
        } @else {
          <p role="status" class="text-muted">Carregando configuração…</p>
        }
      } @else {
        <p class="text-sm text-foreground">
          Renegociação {{ enabled() ? 'habilitada' : 'desabilitada' }} por padrão.
        </p>
        <button type="button" class="btn-primary" [disabled]="saving()" (click)="toggle()">
          {{ saving() ? 'Salvando…' : enabled() ? 'Desabilitar' : 'Habilitar' }}
        </button>
        @if (saved()) {
          <p role="status" class="text-sm text-muted">Configuração salva.</p>
        }
      }
      @if (error()) {
        <p role="alert" class="text-sm text-danger">{{ error() }}</p>
      }
    </section>
  `,
})
export class NegotiationPolicyPage {
  private readonly professionalService = inject(ProfessionalService);
  private readonly destroyRef = inject(DestroyRef);
  readonly enabled = signal<boolean | null>(null);
  readonly saving = signal(false);
  readonly saved = signal(false);
  readonly error = signal('');

  constructor() {
    this.load();
  }

  load(): void {
    this.error.set('');
    this.professionalService
      .getNegotiationPolicy()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ enabled }) => this.enabled.set(enabled),
        error: () => this.error.set('Não foi possível carregar a configuração.'),
      });
  }

  toggle(): void {
    const enabled = this.enabled();
    if (enabled === null || this.saving()) return;
    this.saving.set(true);
    this.saved.set(false);
    this.error.set('');
    this.professionalService
      .setNegotiationPolicy(!enabled)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ enabled }) => {
          this.enabled.set(enabled);
          this.saved.set(true);
          this.saving.set(false);
        },
        error: () => {
          this.error.set('Não foi possível salvar a configuração.');
          this.saving.set(false);
        },
      });
  }
}
