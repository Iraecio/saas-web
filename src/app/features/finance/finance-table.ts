import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideDownload } from '@lucide/angular';
import { UiLoaderComponent } from '../../shared/ui/loader/ui-loader';
import { UiMetric, UiMetricStripComponent } from '../../shared/ui/metric-strip/ui-metric-strip';
import { FinanceList } from './finance-list';

@Component({
  selector: 'app-finance-table',
  imports: [FormsModule, LucideDownload, UiLoaderComponent, UiMetricStripComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ` @let model = list();
    <div class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="text-lg font-semibold">{{ title() }}</h2>
        <button
          class="btn-secondary"
          [disabled]="model.exporting() || !model.data()?.total"
          (click)="download.emit()"
        >
          <svg lucideDownload class="size-4" aria-hidden="true"></svg
          >{{ model.exporting() ? 'Exportando…' : 'Exportar CSV' }}
        </button>
      </div>
      <section class="card grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Filtros">
        <label class="form-label"
          >Buscar
          <input
            type="search"
            maxlength="150"
            class="form-input mt-1"
            [placeholder]="model.placeholder"
            [ngModel]="model.search()"
            (ngModelChange)="model.search.set($event); model.load(1, 300)"
          />
        </label>
        <label class="form-label"
          >Status
          <select
            class="form-input mt-1"
            [ngModel]="model.status()"
            (ngModelChange)="model.status.set($event); model.load(1)"
          >
            <option value="">Todos</option>
            @for (key of keys(model.statuses); track key) {
              <option [value]="key">{{ model.statuses[key] }}</option>
            }
          </select>
        </label>
        <label class="form-label"
          >Data inicial
          <input
            type="date"
            class="form-input mt-1"
            [ngModel]="model.start()"
            (ngModelChange)="model.start.set($event); model.load(1)"
          />
        </label>
        <label class="form-label"
          >Data final
          <input
            type="date"
            class="form-input mt-1"
            [ngModel]="model.end()"
            (ngModelChange)="model.end.set($event); model.load(1)"
          />
        </label>
      </section>
      @if (model.loading()) {
        <div class="py-12 text-center"><ui-loader label="Carregando registros" /></div>
      } @else if (model.error()) {
        <div role="alert" class="alert alert-danger">
          {{ model.error() }}
          <button class="btn-secondary" (click)="model.load()">Tentar novamente</button>
        </div>
      } @else if (model.data()) {
        <ui-metric-strip
          class="max-sm:[&_.metric]:px-3 max-sm:[&_.metric_p]:break-words max-sm:[&_.metric_p:nth-child(2)]:text-lg"
          [metrics]="metrics()"
        />
        <ng-content />
        @if (model.pages() > 1) {
          <div class="flex flex-wrap items-center justify-end gap-3 text-sm">
            <button
              class="btn-secondary"
              [disabled]="model.page() <= 1"
              (click)="model.load(model.page() - 1)"
            >
              Anterior
            </button>
            Página {{ model.page() }} de {{ model.pages() }}
            <button
              class="btn-secondary"
              [disabled]="model.page() >= model.pages()"
              (click)="model.load(model.page() + 1)"
            >
              Próxima
            </button>
          </div>
        }
      }
    </div>`,
})
export class FinanceTable<T, R extends { items: T[]; total: number }> {
  readonly keys = Object.keys;
  readonly title = input.required<string>();
  readonly list = input.required<FinanceList<T, R>>();
  readonly metrics = input.required<UiMetric[]>();
  readonly download = output<void>();
}
