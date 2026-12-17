import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '../../../core/services/api';
import {
  WalletBalance,
  Credit,
  CreditWithContext,
  CreditsListResponse,
  RefundRequest,
  WalletNotification,
  ReportDisputeDto,
  RequestRefundDto,
  Wallet,
} from '../../../core/models/wallet.model';
import { ListResponse, listItems } from '../../../core/utils/list-items';
import { WalletNotificationsResponse, toWalletNotifications } from './wallet-notifications';

@Injectable({ providedIn: 'root' })
export class WalletService {
  private readonly api = inject(ApiService);

  getBalance(): Observable<WalletBalance> {
    return this.api.get<WalletBalance>('/wallet/balance');
  }

  getWallet(): Observable<Wallet> {
    return this.api.get<Wallet>('/wallet');
  }

  listCredits(params?: {
    cursor?: string;
    limit?: number;
    status?: string;
    type?: string;
  }): Observable<CreditsListResponse> {
    const query = new URLSearchParams();
    if (params?.cursor) query.set('cursor', params.cursor);
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.status) query.set('status', params.status);
    if (params?.type) query.set('type', params.type);
    const qs = query.toString();
    return this.api.get<CreditsListResponse>(`/wallet/credits${qs ? '?' + qs : ''}`);
  }

  getCreditWithContext(creditId: string): Observable<CreditWithContext> {
    return this.api.get<CreditWithContext>(`/wallet/credits/${creditId}`);
  }

  reportDispute(creditId: string, dto: ReportDisputeDto): Observable<void> {
    return this.api.post<void>(`/wallet/disputes/${creditId}`, dto);
  }

  requestRefund(creditId: string, dto: RequestRefundDto): Observable<void> {
    return this.api.post<void>(`/wallet/refunds/${creditId}`, dto);
  }

  listRefunds(params?: {
    status?: string;
    offset?: number;
    limit?: number;
  }): Observable<RefundRequest[]> {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.offset !== undefined) query.set('offset', String(params.offset));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api
      .get<ListResponse<RefundRequest>>(`/wallet/refunds${qs ? '?' + qs : ''}`)
      .pipe(map(listItems));
  }

  getNotifications(): Observable<WalletNotification[]> {
    return this.api
      .get<WalletNotificationsResponse>('/wallet/notifications')
      .pipe(map(toWalletNotifications));
  }
}
