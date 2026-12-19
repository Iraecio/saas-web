import { CurrencyPipe } from '@angular/common';
import { StockManagementView } from '../../core/models/reseller-credit.model';
import { UiMetric } from '../../shared/ui/metric-strip/ui-metric-strip';

export function stockMetrics(
  s: StockManagementView['summary'] | null,
  currency: CurrencyPipe,
): UiMetric[] {
  const n = (value: number | undefined) => (s ? (value ?? 0).toLocaleString('pt-BR') : null);
  return [
    {
      label: 'Disponível para venda',
      value: n(s?.totalAvailable),
      hint: 'créditos livres',
      tone: 'success',
    },
    { label: 'Estoque físico', value: n(s?.totalStock), hint: 'em todos os lotes' },
    { label: 'Reservado', value: n(s?.reservedCredits), hint: 'aguardando pagamento' },
    {
      label: 'Margem acumulada',
      value: s ? currency.transform(s.marginCents / 100, 'BRL')?.replace('\u00a0', ' ') : null,
      hint: s ? `Receita ${currency.transform(s.revenueCents / 100, 'BRL')}` : undefined,
    },
  ];
}
