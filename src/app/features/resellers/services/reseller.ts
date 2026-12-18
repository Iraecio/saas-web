import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '../../../core/services/api';
import { Reseller } from '../models/reseller.model';

@Injectable({ providedIn: 'root' })
export class ResellerService {
  private readonly api = inject(ApiService);

  list(): Observable<Reseller[]> {
    return this.api.get<any[]>('/admin/revendedores').pipe(
      map((items) =>
        items.map(
          (item) =>
            ({
              id: item.id,
              ownerId: item.ownerId,
              name: item.companyName || item.owner?.name || 'Revenda sem nome',
              email: item.owner?.email || '',
              phone: item.phone || undefined,
              status: item.isActive ? 'active' : 'inactive',
              timezone: item.timezone,
              maxUsers: item.maxUsers,
              createdAt: item.createdAt,
              updatedAt: item.updatedAt,
            }) as Reseller,
        ),
      ),
    );
  }
}
