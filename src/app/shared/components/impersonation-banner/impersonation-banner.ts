import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  PLATFORM_ID,
  inject,
  signal,
} from '@angular/core';
import { LucideDynamicIcon, LucideEye } from '@lucide/angular';
import { ImpersonationService } from '../../../core/services/impersonation';

/**
 * Faixa de modo: enquanto o superadmin inspeciona outra conta, o painel inteiro
 * precisa dizer isso sem ambiguidade. Cor de atenção sólida, ícone e texto.
 */
@Component({
  selector: 'app-impersonation-banner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideDynamicIcon],
  template: `
    @if (inspection.active() && inspection.session(); as session) {
      <aside class="inspection-banner" role="status" aria-live="polite">
        <div class="flex min-w-0 items-start gap-3">
          <svg [lucideIcon]="eyeIcon" class="mt-0.5 size-4 shrink-0" aria-hidden="true"></svg>
          <div class="min-w-0">
            <p class="text-sm font-semibold">
              Inspeção somente leitura · {{ session.target.name }}
            </p>
            <p class="text-xs opacity-85">
              Perspectiva de
              {{ session.target.role === 'VOICE_ACTOR' ? 'locutor(a)' : 'produtor(a)' }} · termina
              em <span class="tabular-nums">{{ countdown() }}</span>
            </p>
          </div>
        </div>
        <button type="button" class="inspection-banner__exit" (click)="inspection.stop()">
          Voltar ao superadmin
        </button>
      </aside>
    }
  `,
  styles: `
    .inspection-banner {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      padding: 0.75rem 1rem;
      background: var(--ui-warning);
      color: var(--ui-surface);
    }

    @media (width >= 40rem) {
      .inspection-banner {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
      }
    }

    .inspection-banner__exit {
      min-height: 2.75rem;
      flex-shrink: 0;
      padding-inline: 1rem;
      border-radius: var(--ui-radius-md);
      background: var(--ui-surface);
      color: var(--ui-foreground);
      font-size: 0.875rem;
      font-weight: 600;
      transition:
        background-color var(--ui-dur-hover) ease,
        transform var(--ui-dur-press) var(--ui-ease-out);
    }

    @media (hover: hover) and (pointer: fine) {
      .inspection-banner__exit:hover {
        background: var(--ui-surface-subtle);
      }
    }

    @media (prefers-reduced-motion: no-preference) {
      .inspection-banner__exit:active {
        transform: scale(0.97);
      }
    }
  `,
})
export class ImpersonationBannerComponent {
  protected readonly inspection = inject(ImpersonationService);
  protected readonly eyeIcon = LucideEye;
  readonly countdown = signal(this.format());

  constructor() {
    // No servidor não há contagem a mostrar, e um intervalo vivo atrasaria o SSR.
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    const timer = setInterval(() => {
      if (this.inspection.active() && this.inspection.remainingSeconds() === 0) {
        this.inspection.stop();
      }
      this.countdown.set(this.format());
    }, 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  private format(): string {
    const seconds = this.inspection.remainingSeconds();
    return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  }
}
