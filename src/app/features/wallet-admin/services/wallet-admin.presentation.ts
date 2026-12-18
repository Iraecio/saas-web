import { ROLE_LABELS } from '../../../core/models/user-role-presentation';
import { AdminWalletRole, AdminWalletStatus } from '../../../core/models/wallet-admin.model';

/** Mesmo rótulo de papel usado no restante da interface. */
export const WALLET_ROLE_LABELS: Record<AdminWalletRole, string> = ROLE_LABELS;

export function walletRoleLabel(role: AdminWalletRole): string {
  return WALLET_ROLE_LABELS[role] ?? role;
}

export function walletStatusLabel(status: AdminWalletStatus): string {
  return { ACTIVE: 'Ativa', BLOCKED: 'Bloqueada', ARCHIVED: 'Arquivada' }[status];
}

export function walletStatusDescription(status: AdminWalletStatus): string {
  return status === 'ACTIVE'
    ? 'Carteira ativa'
    : status === 'BLOCKED'
      ? 'Conta bloqueada; ações financeiras indisponíveis'
      : 'Carteira arquivada; disponível somente para consulta';
}

export function formatCredits(value: number): string {
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 }).format(value || 0);
}

export const WALLET_AUDIT_ACTIONS: Record<string, string> = {
  ISSUE_CREDIT: 'Emissão de créditos',
  FREEZE_CREDIT: 'Reserva de créditos',
  SPEND_CREDIT: 'Consumo de créditos',
  TRANSFER_CREDIT: 'Transferência',
  CANCEL_CREDIT: 'Cancelamento',
  REFUND_CREDIT: 'Estorno',
  DISPUTE_CREDIT: 'Disputa',
  RECONCILE: 'Conciliação',
  SET_PLATFORM_PRICE: 'Preço da plataforma',
  PURCHASE_STOCK: 'Compra de estoque',
  CONFIRM_PURCHASE: 'Confirmação de compra',
  SELL_CREDITS: 'Venda de créditos',
  RETURN_TO_STOCK: 'Devolução ao estoque',
};
