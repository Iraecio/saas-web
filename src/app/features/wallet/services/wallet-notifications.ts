import { WalletNotification } from '../../../core/models/wallet.model';

interface NotificationCredit {
  expiresAt?: string | null;
  frozenExpiresAt?: string | null;
}

/** GET /wallet/notifications returns the credits behind each alert, not ready-made messages. */
export type WalletNotificationsResponse =
  | WalletNotification[]
  | {
      expiringCredits?: NotificationCredit[] | null;
      frozenCredits?: NotificationCredit[] | null;
    }
  | null
  | undefined;

const dayFormat = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' });

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** One alert per day: three credits expiring on the same date read as one line, not three. */
function groupByDay(
  credits: NotificationCredit[],
  dateOf: (credit: NotificationCredit) => string | null | undefined,
): { at: string; count: number }[] {
  const days = new Map<string, { at: string; count: number }>();
  for (const credit of credits) {
    const at = dateOf(credit);
    if (!at) continue;
    const key = new Date(at).toDateString();
    const day = days.get(key);
    if (day) {
      day.count += 1;
      if (at < day.at) day.at = at;
    } else {
      days.set(key, { at, count: 1 });
    }
  }
  return [...days.values()].sort((a, b) => a.at.localeCompare(b.at));
}

export function toWalletNotifications(response: WalletNotificationsResponse): WalletNotification[] {
  if (Array.isArray(response)) return response;
  if (!response) return [];

  const expiring = groupByDay(response.expiringCredits ?? [], (c) => c.expiresAt).map(
    ({ at, count }): WalletNotification => ({
      type: 'EXPIRING_SOON',
      message: `${plural(count, 'crédito expira', 'créditos expiram')} em ${dayFormat.format(new Date(at))}.`,
      createdAt: at,
    }),
  );
  const frozen = groupByDay(response.frozenCredits ?? [], (c) => c.frozenExpiresAt).map(
    ({ at, count }): WalletNotification => ({
      type: 'FROZEN',
      message: `${plural(count, 'crédito reservado', 'créditos reservados')} até ${dayFormat.format(new Date(at))}.`,
      createdAt: at,
    }),
  );
  return [...expiring, ...frozen];
}
