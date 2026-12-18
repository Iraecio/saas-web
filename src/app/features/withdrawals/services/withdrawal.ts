import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '../../../core/services/api';
import {
  CompleteWithdrawalDto,
  RejectWithdrawalDto,
  WithdrawalListFilters,
  WithdrawalRequest,
} from '../../../core/models/withdrawal.model';
import { ListResponse, listItems } from '../../../core/utils/list-items';

@Injectable({ providedIn: 'root' })
export class WithdrawalService {
  private readonly api = inject(ApiService);

  request(): Observable<WithdrawalRequest> {
    return this.api.post<WithdrawalRequest>('/withdrawals', {});
  }

  list(filters?: WithdrawalListFilters): Observable<WithdrawalRequest[]> {
    const params: Record<string, string | number> = {};
    if (filters?.status) params['status'] = filters.status;
    if (filters?.page) params['page'] = filters.page;
    if (filters?.limit) params['limit'] = filters.limit;
    return this.api
      .get<ListResponse<WithdrawalRequest>>('/withdrawals', params)
      .pipe(map(listItems));
  }

  process(id: string): Observable<WithdrawalRequest> {
    return this.api.post<WithdrawalRequest>(`/withdrawals/${id}/process`, {});
  }

  complete(id: string, dto: CompleteWithdrawalDto, file?: File): Observable<WithdrawalRequest> {
    const body = new FormData();
    if (file) {
      body.append('file', file);
      body.append('paymentReference', dto.paymentReference);
    }
    return this.api.post<WithdrawalRequest>(`/withdrawals/${id}/complete`, file ? body : dto);
  }

  proof(id: string) {
    return this.api.get<{ signedUrl: string }>(`/withdrawals/${id}/proof`);
  }

  reject(id: string, dto: RejectWithdrawalDto): Observable<WithdrawalRequest> {
    return this.api.post<WithdrawalRequest>(`/withdrawals/${id}/reject`, dto);
  }
}
