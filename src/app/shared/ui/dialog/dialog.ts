import { Dialog, DialogConfig, DialogRef, DIALOG_DATA } from '@angular/cdk/dialog';
import { Overlay } from '@angular/cdk/overlay';
import { ComponentType } from '@angular/cdk/portal';
import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Injectable,
  PLATFORM_ID,
  TemplateRef,
  effect,
  inject,
  input,
  output,
  untracked,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { LucideDynamicIcon, LucideTriangleAlert, LucideX } from '@lucide/angular';
import { Observable, filter, map, merge } from 'rxjs';

export interface ConfirmDialogData {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
}

/** sheet = painel lateral à direita, com altura total (detalhes de um registro). */
export type UiDialogSize = 'sm' | 'md' | 'lg' | 'xl' | 'sheet';

const EXIT_MS = 180;
let nextId = 0;

/**
 * Fecha com a animação de saída: o painel e o fundo somem em 180ms e já deixam de
 * capturar cliques no primeiro quadro, então o usuário nunca espera a animação.
 */
export function closeWithExit<R>(ref: DialogRef<R>, result?: R): void {
  const pane = ref.overlayRef.overlayElement;
  if (pane.classList.contains('is-leaving')) return;
  pane.classList.add('is-leaving');
  ref.overlayRef.backdropElement?.classList.add('is-leaving');
  const reduce =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  setTimeout(() => ref.close(result), reduce ? 0 : EXIT_MS);
}

/** Escape e clique fora passam pelo mesmo fechamento animado. */
function wireDismiss<R>(ref: DialogRef<R>, destroyRef: DestroyRef, onDismiss: () => void): void {
  merge(
    ref.backdropClick,
    ref.keydownEvents.pipe(filter((event) => event.key === 'Escape' && !event.defaultPrevented)),
  )
    .pipe(takeUntilDestroyed(destroyRef))
    .subscribe(() => onDismiss());
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function baseConfig<T extends DialogConfig<any, any>>(
  size: UiDialogSize,
  config: T,
  overlay?: Overlay,
): T {
  const sheet =
    size === 'sheet' && overlay
      ? { positionStrategy: overlay.position().global().top('0').right('0') }
      : {};
  return {
    ...sheet,
    hasBackdrop: true,
    disableClose: true,
    autoFocus: 'first-tabbable',
    restoreFocus: true,
    ariaModal: true,
    backdropClass: 'ui-dialog-backdrop',
    ...config,
    panelClass: ['ui-dialog-pane', `ui-dialog-pane--${size}`, ...toArray(config.panelClass)],
  } as T;
}

function toArray(value: string | string[] | undefined): string[] {
  return value ? (Array.isArray(value) ? value : [value]) : [];
}

@Injectable({ providedIn: 'root' })
export class UiDialogService {
  private readonly dialog = inject(Dialog);
  private readonly overlay = inject(Overlay);

  open<C, D = unknown, R = unknown>(
    component: ComponentType<C>,
    config: DialogConfig<D, DialogRef<R, C>> & { size?: UiDialogSize } = {},
  ): DialogRef<R, C> {
    const { size = 'md', ...rest } = config;
    return this.dialog.open<R, D, C>(component, baseConfig(size, rest, this.overlay));
  }

  /** Emite true só quando o usuário confirma; cancelar, Escape e clique fora emitem false. */
  confirm(data: ConfirmDialogData): Observable<boolean> {
    const id = ++nextId;
    return this.open<UiConfirmDialogComponent, ConfirmDialogData, boolean>(
      UiConfirmDialogComponent,
      {
        data,
        size: 'sm',
        role: data.destructive ? 'alertdialog' : 'dialog',
        ariaLabelledBy: `ui-dialog-title-${id}`,
        ariaDescribedBy: `ui-dialog-desc-${id}`,
        autoFocus: data.destructive ? 'dialog' : 'first-tabbable',
      },
    ).closed.pipe(map((result) => result === true));
  }
}

@Component({
  selector: 'ui-confirm-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideDynamicIcon],
  host: { class: 'ui-dialog' },
  template: `
    <div class="ui-dialog__body flex gap-4">
      @if (data.destructive) {
        <span
          class="grid size-10 shrink-0 place-items-center rounded-full bg-danger-subtle text-danger"
          aria-hidden="true"
        >
          <svg [lucideIcon]="warningIcon" class="size-5"></svg>
        </span>
      }
      <div class="min-w-0">
        <h2 [id]="titleId" class="text-lg">{{ data.title }}</h2>
        <p [id]="descriptionId" class="mt-1.5 text-sm leading-6 text-muted">
          {{ data.description }}
        </p>
      </div>
    </div>
    <footer class="ui-dialog__footer">
      <button type="button" class="btn-ghost" (click)="close(false)">
        {{ data.cancelLabel ?? 'Cancelar' }}
      </button>
      <button
        type="button"
        [class]="data.destructive ? 'btn-danger' : 'btn-primary'"
        (click)="close(true)"
      >
        {{ data.confirmLabel ?? 'Confirmar' }}
      </button>
    </footer>
  `,
})
export class UiConfirmDialogComponent {
  protected readonly data = inject<ConfirmDialogData>(DIALOG_DATA);
  private readonly ref = inject<DialogRef<boolean>>(DialogRef);
  protected readonly warningIcon = LucideTriangleAlert;
  /** Os ids vêm da config para nomear o container do CDK, que é o elemento com role=dialog. */
  protected readonly titleId = this.ref.config.ariaLabelledBy ?? `ui-dialog-title-${++nextId}`;
  protected readonly descriptionId = this.ref.config.ariaDescribedBy ?? `ui-dialog-desc-${nextId}`;

  constructor() {
    wireDismiss(this.ref, inject(DestroyRef), () => this.close(false));
  }

  protected close(result: boolean): void {
    closeWithExit(this.ref, result);
  }
}

/**
 * Modal declarativo para conteúdo que vive no template da página:
 *
 *   <ui-modal [open]="editing()" title="Editar pacote" (closed)="editing.set(false)">
 *     ...campos...
 *     <div uiModalFooter>...botões...</div>
 *   </ui-modal>
 *
 * Foco preso, Escape, clique fora, retorno do foco ao gatilho e animação de saída
 * vêm do CDK + closeWithExit; o estado continua sendo da página.
 */
@Component({
  selector: 'ui-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideDynamicIcon],
  template: `
    <ng-template #panel>
      <div class="ui-dialog">
        <header class="ui-dialog__header">
          <div class="min-w-0">
            <h2 [id]="titleId" class="text-lg">{{ title() }}</h2>
            @if (description()) {
              <p [id]="descriptionId" class="mt-1 text-sm text-muted">{{ description() }}</p>
            }
          </div>
          @if (dismissible()) {
            <button
              type="button"
              class="btn-icon -mr-2 -mt-1 size-9 shrink-0"
              aria-label="Fechar"
              (click)="requestClose()"
            >
              <svg [lucideIcon]="closeIcon" class="size-4" aria-hidden="true"></svg>
            </button>
          }
        </header>
        <div class="ui-dialog__body ui-dialog__body--scroll">
          <ng-content />
        </div>
        <ng-content select="[uiModalFooter]" />
      </div>
    </ng-template>
  `,
})
export class UiModalComponent {
  readonly open = input(false);
  readonly title = input.required<string>();
  readonly description = input<string>();
  readonly size = input<UiDialogSize>('md');
  /** false para diálogos que exigem decisão (sem X, Escape nem clique fora). */
  readonly dismissible = input(true);
  readonly closed = output<void>();

  private readonly dialog = inject(Dialog);
  private readonly overlay = inject(Overlay);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly destroyRef = inject(DestroyRef);
  private readonly panel = viewChild.required<TemplateRef<unknown>>('panel');
  private ref: DialogRef<unknown> | null = null;

  protected readonly closeIcon = LucideX;
  protected readonly titleId = `ui-modal-title-${++nextId}`;
  protected readonly descriptionId = `ui-modal-desc-${nextId}`;

  constructor() {
    effect(() => {
      const open = this.open();
      if (!this.isBrowser) return;
      untracked(() => (open ? this.show() : this.hide()));
    });
    this.destroyRef.onDestroy(() => this.ref?.close());
  }

  protected requestClose(): void {
    if (this.dismissible()) this.closed.emit();
  }

  private show(): void {
    if (this.ref) return;
    const ref = this.dialog.open(
      this.panel(),
      baseConfig(
        this.size(),
        {
          ariaLabel: null,
          ariaLabelledBy: this.titleId,
          ariaDescribedBy: this.description() ? this.descriptionId : null,
        },
        this.overlay,
      ),
    );
    this.ref = ref;
    wireDismiss(ref, this.destroyRef, () => this.requestClose());
    ref.closed.subscribe(() => {
      if (this.ref === ref) this.ref = null;
    });
  }

  private hide(): void {
    if (this.ref) closeWithExit(this.ref);
  }
}
