import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  LucideBell,
  LucideDynamicIcon,
  LucideInbox,
  LucidePlus,
  LucideSearch,
  LucideTrash2,
} from '@lucide/angular';
import { NotificationService } from '../../../../core/services/notification';
import { UiBadgeComponent } from '../../../../shared/ui/badge/ui-badge';
import { UiButtonComponent } from '../../../../shared/ui/button/ui-button';
import { UiCardComponent } from '../../../../shared/ui/card/ui-card';
import { UiDialogService, UiModalComponent } from '../../../../shared/ui/dialog/dialog';
import { UiLoaderComponent } from '../../../../shared/ui/loader/ui-loader';
import {
  UiMetric,
  UiMetricStripComponent,
} from '../../../../shared/ui/metric-strip/ui-metric-strip';
import { UiPageHeaderComponent } from '../../../../shared/ui/page-header/ui-page-header';
import { UiStateComponent } from '../../../../shared/ui/state/ui-state';
import { UiStatusComponent } from '../../../../shared/ui/status/ui-status';

/**
 * Guia vivo do sistema "Sinal limpo": cada bloco usa os componentes reais, então
 * o que aparece aqui é exatamente o que as telas recebem.
 */
@Component({
  selector: 'app-ui-kit',
  imports: [
    LucideDynamicIcon,
    UiBadgeComponent,
    UiButtonComponent,
    UiCardComponent,
    UiLoaderComponent,
    UiMetricStripComponent,
    UiModalComponent,
    UiPageHeaderComponent,
    UiStateComponent,
    UiStatusComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-6xl space-y-6 p-5 lg:p-8">
      <ui-page-header
        eyebrow="Fundamentos"
        title="Sinal limpo"
        description="Tokens, componentes e movimento do painel. Tudo aqui é o componente real usado nas telas."
      />

      <section aria-labelledby="kit-colors">
        <h2 id="kit-colors" class="sr-only">Cores</h2>
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          @for (color of colors; track color.token) {
            <div class="flex items-center gap-3 rounded-md border border-border bg-surface p-3">
              <span
                class="size-9 shrink-0 rounded-sm"
                [style.background]="'var(' + color.token + ')'"
                [style.box-shadow]="'inset 0 0 0 1px var(--ui-border)'"
              ></span>
              <div class="min-w-0">
                <p class="text-sm font-medium text-foreground">{{ color.name }}</p>
                <code class="text-xs text-muted">{{ color.token }}</code>
              </div>
            </div>
          }
        </div>
      </section>

      <ui-card
        title="Métricas"
        description="Uma superfície com divisórias, no lugar de um card por número."
      >
        <ui-metric-strip [metrics]="metrics" />
      </ui-card>

      <ui-card
        title="Ações"
        description="Uma ação primária por área; as demais ficam secundárias ou discretas."
      >
        <div class="flex flex-wrap gap-3">
          <ui-button
            ><svg [lucideIcon]="icons.plus" class="size-4" aria-hidden="true"></svg>Criar
            pedido</ui-button
          >
          <ui-button variant="secondary"
            ><svg [lucideIcon]="icons.search" class="size-4" aria-hidden="true"></svg
            >Pesquisar</ui-button
          >
          <ui-button variant="ghost"
            ><svg [lucideIcon]="icons.bell" class="size-4" aria-hidden="true"></svg
            >Notificações</ui-button
          >
          <ui-button variant="destructive" (click)="confirmDelete()"
            ><svg [lucideIcon]="icons.trash" class="size-4" aria-hidden="true"></svg
            >Excluir</ui-button
          >
          <ui-button [loading]="saving()" (click)="simulateSave()">Salvar alterações</ui-button>
          <ui-button [disabled]="true" variant="secondary">Indisponível</ui-button>
        </div>
      </ui-card>

      <div class="grid gap-6 lg:grid-cols-2">
        <ui-card
          title="Formulário"
          description="Rótulo sempre visível, dica abaixo e erro ligado ao campo."
        >
          <div class="grid gap-4">
            <div>
              <label for="kit-name" class="form-label">Nome do projeto</label>
              <input id="kit-name" class="form-input" value="Campanha de julho" />
            </div>
            <div>
              <label for="kit-email" class="form-label">E-mail do responsável</label>
              <input
                id="kit-email"
                class="form-input"
                type="email"
                value="sem-arroba"
                aria-invalid="true"
                aria-describedby="kit-email-error"
              />
              <p id="kit-email-error" class="form-error">Informe um e-mail válido.</p>
            </div>
            <div>
              <label for="kit-type" class="form-label">Tipo</label>
              <select id="kit-type" class="form-input">
                <option>Locução</option>
                <option>Produção</option>
              </select>
              <p class="form-hint">Define quem pode aceitar o pedido.</p>
            </div>
          </div>
        </ui-card>

        <ui-card
          title="Status e alertas"
          description="Cor nunca sozinha: sempre com texto e ícone."
        >
          <div class="flex flex-wrap gap-2">
            <ui-status>Rascunho</ui-status>
            <ui-status tone="brand">Em produção</ui-status>
            <ui-status tone="success">Concluído</ui-status>
            <ui-status tone="warning">Aguardando</ui-status>
            <ui-status tone="danger">Falhou</ui-status>
          </div>
          <div class="mt-3 flex flex-wrap gap-2">
            <ui-badge>Padrão</ui-badge>
            <ui-badge tone="info">Novo</ui-badge>
          </div>
          <div class="mt-5 space-y-3">
            <div class="alert alert-info">Os pedidos de hoje entram na fila às 18h.</div>
            <div class="alert alert-danger" role="alert">
              Não foi possível salvar. Tente novamente.
            </div>
          </div>
        </ui-card>
      </div>

      <div class="grid gap-6 lg:grid-cols-2">
        <ui-card title="Estados" description="Carregando, vazio e erro com o mesmo desenho.">
          <div class="grid gap-4 sm:grid-cols-2">
            <ui-state kind="loading" title="Carregando pedidos" />
            <ui-state
              kind="empty"
              [icon]="icons.inbox"
              title="Nenhum pedido"
              description="Os pedidos aparecem aqui."
            />
          </div>
          <div class="mt-4 flex items-center gap-3 text-sm text-muted">
            <ui-loader size="sm" label="Sincronizando" /> Indicador compacto
          </div>
        </ui-card>

        <ui-card title="Retorno" description="Toasts no canto, diálogos centrados.">
          <div class="flex flex-wrap gap-3">
            <ui-button variant="secondary" (click)="notify.success('Pedido enviado ao locutor.')"
              >Sucesso</ui-button
            >
            <ui-button
              variant="secondary"
              (click)="notify.info('Nova versão do roteiro disponível.')"
              >Informação</ui-button
            >
            <ui-button variant="secondary" (click)="notify.warning('O prazo vence amanhã.')"
              >Atenção</ui-button
            >
            <ui-button
              variant="secondary"
              (click)="notify.error('Não foi possível enviar o áudio.')"
              >Erro</ui-button
            >
            <ui-button variant="ghost" (click)="modalOpen.set(true)">Abrir modal</ui-button>
          </div>
        </ui-card>
      </div>
    </div>

    <ui-modal
      [open]="modalOpen()"
      title="Editar pacote"
      description="As mudanças valem para os próximos pedidos."
      (closed)="modalOpen.set(false)"
    >
      <label for="kit-modal-name" class="form-label">Nome do pacote</label>
      <input id="kit-modal-name" class="form-input" value="Locução padrão" />
      <footer uiModalFooter class="ui-dialog__footer">
        <button type="button" class="btn-ghost" (click)="modalOpen.set(false)">Cancelar</button>
        <button type="button" class="btn-primary" (click)="modalOpen.set(false)">Salvar</button>
      </footer>
    </ui-modal>
  `,
})
export class UiKitComponent {
  private readonly dialog = inject(UiDialogService);
  protected readonly notify = inject(NotificationService);
  protected readonly saving = signal(false);
  protected readonly modalOpen = signal(false);

  protected readonly icons = {
    plus: LucidePlus,
    search: LucideSearch,
    bell: LucideBell,
    trash: LucideTrash2,
    inbox: LucideInbox,
  };

  protected readonly colors = [
    { name: 'Ação', token: '--ui-primary' },
    { name: 'Sucesso', token: '--ui-success' },
    { name: 'Atenção', token: '--ui-warning' },
    { name: 'Perigo', token: '--ui-danger' },
  ];

  protected readonly metrics: UiMetric[] = [
    { label: 'Pedidos no mês', value: 128 },
    { label: 'Em produção', value: 14 },
    { label: 'Em atraso', value: 2, tone: 'warning' },
    { label: 'Entregues', value: 112, tone: 'success' },
  ];

  protected simulateSave(): void {
    this.saving.set(true);
    setTimeout(() => {
      this.saving.set(false);
      this.notify.success('Alterações salvas.');
    }, 1200);
  }

  protected confirmDelete(): void {
    this.dialog
      .confirm({
        title: 'Excluir item?',
        description: 'Esta ação é permanente e não poderá ser desfeita.',
        confirmLabel: 'Excluir',
        destructive: true,
      })
      .subscribe((confirmed) => {
        if (confirmed) this.notify.success('Item excluído.');
      });
  }
}
