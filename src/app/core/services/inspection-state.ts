import { isPlatformBrowser } from '@angular/common';
import { inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { InspectionSession } from '../models/professional-admin.model';

const STORAGE_KEY = 'saas-web.inspection';

@Injectable({ providedIn: 'root' })
export class InspectionState {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly sessionSignal = signal<InspectionSession | null>(this.restore());

  readonly session = this.sessionSignal.asReadonly();

  clear(): void {
    this.sessionSignal.set(null);
    if (this.browser) sessionStorage.removeItem(STORAGE_KEY);
  }

  private restore(): InspectionSession | null {
    if (!this.browser) return null;
    try {
      const value = sessionStorage.getItem(STORAGE_KEY);
      const session = value ? (JSON.parse(value) as InspectionSession) : null;
      if (!session?.inspectionToken || !(Date.parse(session.expiresAt) > Date.now())) {
        sessionStorage.removeItem(STORAGE_KEY);
        return null;
      }
      return session;
    } catch {
      sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
  }

  store(session: InspectionSession): void {
    this.sessionSignal.set(session);
    if (this.browser) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  }
}
