import { describe, expect, it } from 'vitest';
import { toWalletNotifications } from './wallet-notifications';

describe('toWalletNotifications', () => {
  it('keeps a list that already holds notifications', () => {
    const list = [{ type: 'FROZEN' as const, message: 'x', createdAt: '2026-12-20T00:00:00Z' }];
    expect(toWalletNotifications(list)).toBe(list);
  });

  it('turns the credits the API returns into one alert per day', () => {
    const result = toWalletNotifications({
      expiringCredits: [
        { expiresAt: '2026-12-20T15:00:00Z' },
        { expiresAt: '2026-12-20T12:00:00Z' },
        { expiresAt: '2026-12-22T12:00:00Z' },
      ],
      frozenCredits: [{ frozenExpiresAt: '2026-12-18T12:00:00Z' }],
    });
    expect(result.map((n) => [n.type, n.message, n.createdAt])).toEqual([
      ['EXPIRING_SOON', '2 créditos expiram em 20/12.', '2026-12-20T12:00:00Z'],
      ['EXPIRING_SOON', '1 crédito expira em 22/12.', '2026-12-22T12:00:00Z'],
      ['FROZEN', '1 crédito reservado até 18/12.', '2026-12-18T12:00:00Z'],
    ]);
  });

  it('returns nothing for an empty or missing response', () => {
    expect(toWalletNotifications({ expiringCredits: [], frozenCredits: [] })).toEqual([]);
    expect(toWalletNotifications(null)).toEqual([]);
  });
});
