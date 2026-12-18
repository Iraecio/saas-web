import { computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { EMPTY, expand, finalize, reduce, Subscription } from 'rxjs';
import { ApiService } from '../../core/services/api';
import { NotificationService } from '../../core/services/notification';

export const money = (cents: number) =>
  (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export function periodParams(start: string, end: string) {
  const until = end ? new Date(end + 'T00:00:00') : null;
  if (until) until.setDate(until.getDate() + 1);
  return {
    from: start ? new Date(start + 'T00:00:00').toISOString() : undefined,
    until: until?.toISOString(),
  };
}

export function csvCell(value: unknown) {
  const text = String(value ?? '');
  const prefix = /^\s*[=+@-]/.test(text) ? "'" : '';
  return '"' + prefix + text.replaceAll('"', '""') + '"';
}

export class FinanceList<T, R extends { items: T[]; total: number }> {
  private readonly api = inject(ApiService);
  private readonly notify = inject(NotificationService);
  private readonly destroy = inject(DestroyRef);
  private subscription?: Subscription;
  readonly data = signal<R | null>(null);
  readonly loading = signal(false);
  readonly exporting = signal(false);
  readonly error = signal('');
  readonly page = signal(1);
  readonly limit = 20;
  readonly pages = computed(() => Math.ceil((this.data()?.total ?? 0) / this.limit));
  readonly search = signal('');
  readonly status = signal('');
  readonly start = signal('');
  readonly end = signal('');
  private timer?: ReturnType<typeof setTimeout>;
  constructor(
    private readonly endpoint: string,
    readonly statuses: Record<string, string>,
    readonly placeholder: string,
  ) {
    this.destroy.onDestroy(() => clearTimeout(this.timer));
    inject(ActivatedRoute)
      .queryParamMap.pipe(takeUntilDestroyed())
      .subscribe((params) => {
        const status = params.get('status') ?? '';
        this.status.set(Object.hasOwn(statuses, status) ? status : '');
        this.load(1);
      });
  }
  private params() {
    const status = this.status();
    return {
      ...periodParams(this.start(), this.end()),
      search: this.search().trim() || undefined,
      status: status === 'REVIEW' ? undefined : status || undefined,
      review: status === 'REVIEW' ? 'true' : undefined,
    };
  }
  load(page = this.page(), delay = 0) {
    clearTimeout(this.timer);
    this.subscription?.unsubscribe();
    this.page.set(page);
    this.data.set(null);
    this.error.set('');
    if (this.start() && this.end() && this.end() < this.start()) {
      this.loading.set(false);
      this.error.set('A data final deve ser igual ou posterior à inicial.');
      return;
    }
    this.loading.set(true);
    const request = () => {
      this.subscription = this.api
        .get<R>(this.endpoint, { ...this.params(), page, limit: this.limit })
        .pipe(
          takeUntilDestroyed(this.destroy),
          finalize(() => this.loading.set(false)),
        )
        .subscribe({
          next: (result) => {
            if (!result.items.length && page > 1 && result.total <= (page - 1) * this.limit) {
              this.load(Math.max(1, Math.ceil(result.total / this.limit)));
              return;
            }
            this.data.set(result);
          },
          error: (e) => this.error.set(e.message || 'Não foi possível carregar os registros.'),
        });
    };
    if (delay) this.timer = setTimeout(request, delay);
    else request();
  }
  exportCsv(name: string, headers: string[], row: (item: T) => unknown[]) {
    if (this.exporting() || !this.data()?.total) return;
    this.exporting.set(true);
    const params = this.params();
    const fetchPage = (page: number) =>
      this.api.get<R>(this.endpoint, { ...params, page, limit: 100 });
    fetchPage(1)
      .pipe(
        expand((result, i) =>
          result.items.length && (i + 1) * 100 < result.total ? fetchPage(i + 2) : EMPTY,
        ),
        reduce(
          (lines, result) => {
            for (const item of result.items) lines.push(row(item).map(csvCell).join(';'));
            return lines;
          },
          [headers.map(csvCell).join(';')],
        ),
        takeUntilDestroyed(this.destroy),
        finalize(() => this.exporting.set(false)),
      )
      .subscribe({
        next: (lines) => {
          const link = document.createElement('a');
          link.href = URL.createObjectURL(
            new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }),
          );
          link.download = name + '-' + new Date().toISOString().slice(0, 10) + '.csv';
          link.click();
          URL.revokeObjectURL(link.href);
        },
        error: () => this.notify.error('Não foi possível exportar os registros.'),
      });
  }
}
