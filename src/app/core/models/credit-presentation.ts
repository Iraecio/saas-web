import {
  LucideAward,
  LucideBadgePercent,
  LucideCoins,
  LucideCreditCard,
  LucideGift,
  type LucideIconInput,
} from '@lucide/angular';
import type { UiTone } from '../../shared/ui/status/ui-status';
import { CreditOriginType, CreditStatus, CreditType, RefundStatus } from './wallet.model';

/** Rótulos e tons únicos de créditos em todas as telas de carteira. */
export const CREDIT_STATUS_LABELS: Record<CreditStatus, string> = {
  AVAILABLE: 'Disponível',
  FROZEN: 'Reservado',
  SPENT: 'Gasto',
  CANCELLED: 'Cancelado',
  REFUNDED: 'Reembolsado',
  EXPIRED: 'Expirado',
};

export const CREDIT_STATUS_TONES: Record<CreditStatus, UiTone> = {
  AVAILABLE: 'success',
  FROZEN: 'info',
  SPENT: 'neutral',
  CANCELLED: 'danger',
  REFUNDED: 'warning',
  EXPIRED: 'neutral',
};

export const CREDIT_TYPE_LABELS: Record<CreditType, string> = {
  PAID: 'Pago',
  PROMOTIONAL: 'Promocional',
  EARNED: 'Ganho',
  BONUS: 'Bônus',
};

export const CREDIT_TYPE_ICONS: Record<CreditType, LucideIconInput> = {
  PAID: LucideCreditCard,
  PROMOTIONAL: LucideBadgePercent,
  EARNED: LucideAward,
  BONUS: LucideGift,
};

export const CREDIT_ORIGIN_LABELS: Record<CreditOriginType, string> = {
  PURCHASE: 'Compra',
  SERVICE_PAYMENT: 'Serviço',
  ADJUSTMENT: 'Ajuste',
  PROMOTION: 'Promoção',
  BONUS: 'Bônus',
};

export function creditStatusLabel(status: string): string {
  return CREDIT_STATUS_LABELS[status as CreditStatus] ?? status;
}

export function creditStatusTone(status: string): UiTone {
  return CREDIT_STATUS_TONES[status as CreditStatus] ?? 'neutral';
}

export function creditTypeLabel(type: string): string {
  return CREDIT_TYPE_LABELS[type as CreditType] ?? type;
}

export function creditTypeIcon(type: string): LucideIconInput {
  return CREDIT_TYPE_ICONS[type as CreditType] ?? LucideCoins;
}

export function creditOriginLabel(origin: string): string {
  return CREDIT_ORIGIN_LABELS[origin as CreditOriginType] ?? origin;
}

export const REFUND_STATUS_LABELS: Record<RefundStatus, string> = {
  REQUESTED: 'Solicitado',
  APPROVED: 'Aprovado',
  PROCESSING: 'Processando',
  COMPLETED: 'Concluído',
  REJECTED: 'Rejeitado',
  CANCELLED: 'Cancelado',
};

const REFUND_STATUS_TONES: Record<RefundStatus, UiTone> = {
  REQUESTED: 'warning',
  APPROVED: 'info',
  PROCESSING: 'info',
  COMPLETED: 'success',
  REJECTED: 'danger',
  CANCELLED: 'neutral',
};

export function refundStatusLabel(status: string): string {
  return REFUND_STATUS_LABELS[status as RefundStatus] ?? status;
}

export function refundStatusTone(status: string): UiTone {
  return REFUND_STATUS_TONES[status as RefundStatus] ?? 'neutral';
}
