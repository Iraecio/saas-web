import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, effect, inject, signal } from '@angular/core';
import { EMPTY, Subject, catchError, exhaustMap, fromEvent, merge, timer } from 'rxjs';
import { ApiService } from './api';
import { AppStateService } from './app-state';
import { ImpersonationService } from './impersonation';

interface ActionDecision {
  key: string;
  allowed: boolean;
}

@Injectable({ providedIn: 'root' })
export class AccessPolicyService {
  private readonly api = inject(ApiService);
  private readonly state = inject(AppStateService);
  private readonly inspection = inject(ImpersonationService);
  private readonly blocked = signal(new Set<string>());

  readonly pending = signal<string[]>([]);
  readonly unavailable = signal(false);
  readonly refresh = new Subject<void>();

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    effect((onCleanup) => {
      const user = this.state.user();
      this.inspection.session();
      this.blocked.set(new Set());
      this.pending.set([]);
      this.unavailable.set(false);
      if (!user) return;
      const subscription = merge(this.refresh, timer(0, 30000), fromEvent(window, 'focus'))
        .pipe(
          exhaustMap(() =>
            this.api
              .get<{ pending: string[]; actions: ActionDecision[] }>('/access-policy/me')
              .pipe(
                // Keep the last decision on transient failure. The API checks each operation again.
                catchError(() => {
                  this.unavailable.set(true);
                  return EMPTY;
                }),
              ),
          ),
        )
        .subscribe(({ pending, actions: rows }) => {
          this.unavailable.set(false);
          this.pending.set(pending);
          this.blocked.set(new Set(rows.filter((row) => !row.allowed).map((row) => row.key)));
        });
      onCleanup(() => subscription.unsubscribe());
    });
  }

  blockedByPolicy(key: string) {
    return this.blocked().has(key);
  }
}
