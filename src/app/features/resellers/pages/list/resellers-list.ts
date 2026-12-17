import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { UiCardComponent } from '../../../../shared/ui/card/ui-card';
import { TableColumn, TableComponent } from '../../../../shared/components/table/table';
import { Reseller } from '../../models/reseller.model';
import { ResellerService } from '../../services/reseller';

@Component({
  selector: 'app-resellers-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiCardComponent, TableComponent],
  template: `
    <div class="page-root kuber-page">
      <header class="kuber-page-header mb-5 flex items-center justify-between">
        <div>
          <h1>Revendedores</h1>
          <p class="mt-1 text-sm text-muted">Revendas cadastradas na plataforma.</p>
        </div>
      </header>

      <ui-card>
        <div
          class="kuber-table-toolbar -mx-5 -mt-5 mb-5 flex flex-col gap-3 rounded-t-lg sm:flex-row"
        >
          <input
            aria-label="Buscar revendedor"
            type="search"
            class="form-input flex-1"
            placeholder="Buscar por nome ou email..."
            [value]="search()"
            (input)="search.set($any($event.target).value)"
          />
          <select
            aria-label="Filtrar por status"
            class="form-input sm:w-48"
            [value]="statusFilter()"
            (change)="statusFilter.set($any($event.target).value)"
          >
            <option value="">Todos os status</option>
            <option value="active">Ativo</option>
            <option value="inactive">Inativo</option>
            <option value="suspended">Suspenso</option>
          </select>
        </div>

        <app-table
          [columns]="columns"
          [data]="$any(filtered())"
          [pageSize]="10"
          [showActions]="true"
          (rowEdit)="onEdit($any($event))"
          (rowDelete)="onDelete($any($event))"
        />
      </ui-card>
    </div>
  `,
})
export class ResellersListComponent {
  private readonly resellerService = inject(ResellerService);

  readonly search = signal('');
  readonly statusFilter = signal<'' | 'active' | 'inactive' | 'suspended'>('');
  private readonly resellersSignal = signal<Reseller[]>([]);
  readonly isLoading = signal(true);
  readonly error = signal<string | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'name', label: 'Nome', sortable: true },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'maxUsers', label: 'Limite de usuários', sortable: true },
    { key: 'timezone', label: 'Fuso horário' },
    {
      key: 'status',
      label: 'Status',
      format: (v) => this.formatStatus(String(v)),
    },
    { key: 'createdAt', label: 'Criado em', sortable: true },
  ];

  readonly filtered = computed(() => {
    const term = this.search().toLowerCase().trim();
    const status = this.statusFilter();
    return this.resellersSignal().filter((r) => {
      if (status && r.status !== status) return false;
      if (!term) return true;
      return r.name.toLowerCase().includes(term) || r.email.toLowerCase().includes(term);
    });
  });

  constructor() {
    this.loadResellers();
  }

  private loadResellers(): void {
    this.resellerService.list().subscribe({
      next: (resellers) => {
        this.resellersSignal.set(resellers);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.error.set(err.message || 'Erro ao carregar revendedores');
        this.isLoading.set(false);
      },
    });
  }

  onEdit(reseller: Reseller): void {
    console.log('edit', reseller);
  }

  onDelete(reseller: Reseller): void {
    console.log('delete', reseller);
  }

  private formatStatus(status: string): string {
    const labels: Record<string, string> = {
      active: 'Ativo',
      inactive: 'Inativo',
      suspended: 'Suspenso',
    };
    return labels[status] ?? status;
  }
}
