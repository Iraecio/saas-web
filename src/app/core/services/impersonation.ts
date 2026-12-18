import { computed, inject, Injectable } from '@angular/core';
import { InspectionState } from './inspection-state';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { InspectionSession } from '../models/professional-admin.model';
import { UserRole } from '../models/user.model';
import { ApiService } from './api';

@Injectable({ providedIn: 'root' })
export class ImpersonationService {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly state = inject(InspectionState);
  readonly session = this.state.session;
  readonly active = computed(() => !!this.session());
  readonly token = computed(() =>
    this.active() ? (this.session()?.inspectionToken ?? null) : null,
  );
  readonly effectiveRole = computed<UserRole | null>(() => this.session()?.target.role ?? null);

  start(targetUserId: string, reason: string): Observable<InspectionSession> {
    return this.api
      .post<InspectionSession>('/admin/impersonation-sessions', { targetUserId, reason })
      .pipe(tap((session) => this.state.store(session)));
  }

  stop(): void {
    const session = this.session();
    this.state.clear();
    if (session)
      this.api
        .delete<void>(`/admin/impersonation-sessions/${session.id}`)
        .subscribe({ error: () => void 0 });
    void this.router.navigate(['/admin/users'], { queryParams: { tab: 'professionals' } });
  }

  remainingSeconds(): number {
    const expiresAt = this.session()?.expiresAt;
    return expiresAt
      ? Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000))
      : 0;
  }
}
