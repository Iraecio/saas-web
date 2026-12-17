import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type UiButtonVariant = 'primary' | 'secondary' | 'destructive' | 'ghost';
export type UiButtonSize = 'sm' | 'md' | 'lg' | 'icon';

const VARIANT_CLASS: Record<UiButtonVariant, string> = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  destructive: 'btn-danger',
  ghost: 'btn-ghost',
};

const SIZE_CLASS: Record<UiButtonSize, string> = {
  sm: '!min-h-8 !px-3 !text-xs',
  md: '',
  lg: '!min-h-11 !px-5',
  icon: '!size-10 !min-h-0 !p-0',
};

/**
 * Botão do sistema sobre as classes .btn-*. No carregamento o rótulo fica invisível
 * mas continua ocupando espaço: a largura não muda e nada ao redor se desloca.
 */
@Component({
  selector: 'ui-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex' },
  template: `
    <button
      [type]="type()"
      [disabled]="disabled() || loading()"
      [class]="classes()"
      [attr.aria-busy]="loading() || null"
    >
      <span class="inline-flex items-center justify-center gap-2" [class.invisible]="loading()">
        <ng-content />
      </span>
      @if (loading()) {
        <span class="absolute inset-0 grid place-items-center" aria-hidden="true">
          <span
            class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent [animation-duration:650ms]"
          ></span>
        </span>
        <span class="sr-only">{{ loadingLabel() }}</span>
      }
    </button>
  `,
})
export class UiButtonComponent {
  readonly variant = input<UiButtonVariant>('primary');
  readonly size = input<UiButtonSize>('md');
  readonly type = input<'button' | 'submit' | 'reset'>('button');
  readonly disabled = input(false);
  readonly loading = input(false);
  readonly loadingLabel = input('Processando');

  protected readonly classes = computed(
    () => `relative w-full ${VARIANT_CLASS[this.variant()]} ${SIZE_CLASS[this.size()]}`,
  );
}
