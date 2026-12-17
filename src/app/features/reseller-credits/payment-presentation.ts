import type { UiTone } from '../../shared/ui/status/ui-status';
import { PaymentTransactionStatus } from '../../core/models/reseller-credit.model';

/** Rótulos de pagamento compartilhados pela compra (revenda) e pela gestão (admin). */
export const PAYMENT_STATUS_LABEL: Record<PaymentTransactionStatus, string> = {
  CREATED: 'Criado',
  AWAITING_PAYMENT: 'Aguardando pagamento',
  AWAITING_REVIEW: 'Em análise',
  PROCESSING: 'Processando',
  PAID: 'Aprovado',
  DECLINED: 'Recusado',
  EXPIRED: 'Expirado',
  CANCELLED: 'Cancelado',
  DIVERGENT: 'Em divergência',
  REFUNDED: 'Estornado',
  DISPUTED: 'Em contestação',
};

export const PAYMENT_STATUS_CLASS: Record<PaymentTransactionStatus, string> = {
  CREATED: 'bg-surface-subtle text-foreground',
  AWAITING_PAYMENT: 'bg-warning-subtle text-warning',
  AWAITING_REVIEW: 'bg-brand-subtle text-brand',
  PROCESSING: 'bg-brand-subtle text-brand',
  PAID: 'bg-success-subtle text-success',
  DECLINED: 'bg-danger-subtle text-danger',
  EXPIRED: 'bg-surface-subtle text-foreground',
  CANCELLED: 'bg-surface-subtle text-foreground',
  DIVERGENT: 'bg-warning-subtle text-warning',
  REFUNDED: 'bg-brand-subtle text-brand',
  DISPUTED: 'bg-danger-subtle text-danger',
};

export const PAYMENT_STATUS_DESCRIPTION: Record<PaymentTransactionStatus, string> = {
  CREATED: 'O pagamento foi criado e aguarda inicialização.',
  AWAITING_PAYMENT: 'Realize o pagamento e envie o comprovante.',
  AWAITING_REVIEW: 'O comprovante está aguardando análise da plataforma.',
  PROCESSING: 'O provedor está processando o pagamento.',
  PAID: 'Pagamento aprovado e créditos liberados.',
  DECLINED: 'Pagamento recusado pela plataforma ou pelo provedor.',
  EXPIRED: 'O prazo para realizar este pagamento expirou.',
  CANCELLED: 'Este pagamento foi cancelado.',
  DIVERGENT: 'O pagamento possui uma divergência em análise.',
  REFUNDED: 'O pagamento foi estornado.',
  DISPUTED: 'O pagamento está em contestação.',
};

export const PAYMENT_EVENT_LABEL: Record<string, string> = {
  CREATED: 'Pagamento iniciado',
  PROOF_SUBMITTED: 'Comprovante enviado',
  REVIEW_APPROVED: 'Comprovante aprovado',
  REVIEW_REJECTED: 'Comprovante recusado',
  PROVIDER_UPDATE: 'Atualização do provedor',
  STATUS_CHANGED: 'Situação atualizada',
  RECONCILED: 'Pagamento conciliado',
  REFUNDED: 'Pagamento estornado',
  DISPUTED: 'Pagamento contestado',
  PROCESSING_FAILED: 'Falha no processamento',
};

export const PAYMENT_STATUS_TONE: Record<PaymentTransactionStatus, UiTone> = {
  CREATED: 'neutral',
  AWAITING_PAYMENT: 'warning',
  AWAITING_REVIEW: 'info',
  PROCESSING: 'info',
  PAID: 'success',
  DECLINED: 'danger',
  EXPIRED: 'neutral',
  CANCELLED: 'neutral',
  DIVERGENT: 'warning',
  REFUNDED: 'info',
  DISPUTED: 'danger',
};

export function paymentStatusLabel(status: string | null | undefined): string {
  if (!status) return '—';
  return PAYMENT_STATUS_LABEL[status as PaymentTransactionStatus] ?? status;
}

export function paymentStatusTone(status: string | null | undefined): UiTone {
  return PAYMENT_STATUS_TONE[status as PaymentTransactionStatus] ?? 'neutral';
}

export function paymentEventLabel(type?: string | null): string {
  return PAYMENT_EVENT_LABEL[type ?? ''] ?? 'Atualização do pagamento';
}
