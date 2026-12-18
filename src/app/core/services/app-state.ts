import { Injectable, PLATFORM_ID, computed, effect, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { InspectionState } from './inspection-state';
import { User } from '../models/user.model';

export type Theme = 'light' | 'dark';

@Injectable({ providedIn: 'root' })
export class AppStateService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  private readonly userSignal = signal<User | null>(null);
  private readonly loadingSignal = signal(false);
  private readonly themeSignal = signal<Theme>(this.readInitialTheme());
  private readonly sidebarOpenSignal = signal(true);

  private readonly inspection = inject(InspectionState);
  // Keep the authenticated account intact while the panel displays the professional.
  readonly user = computed<User | null>(() => {
    const actor = this.userSignal();
    const target = this.inspection.session()?.target;
    return actor?.role === 'SUPER_ADMIN' && target ? target : actor;
  });
  readonly isLoading = this.loadingSignal.asReadonly();
  readonly theme = this.themeSignal.asReadonly();
  readonly sidebarOpen = this.sidebarOpenSignal.asReadonly();

  readonly isAuthenticated = computed(() => this.userSignal() !== null);
  readonly userRole = computed(() => this.user()?.role ?? null);
  readonly isProfessionalApplicant = computed(() => {
    const user = this.user();
    return user?.role === 'CLIENT' && !user.resellerId;
  });
  readonly userName = computed(() => this.user()?.name ?? this.user()?.email ?? 'Usuário');
  readonly isAdmin = computed(() => {
    const role = this.user()?.role;
    return role === 'ADMIN' || role === 'SUPER_ADMIN';
  });
  readonly isSuperAdmin = computed(() => {
    const role = this.user()?.role;
    return role === 'SUPER_ADMIN' || role === 'ADMIN';
  });
  readonly isReseller = computed(() => {
    const role = this.user()?.role;
    return role === 'RESELLER' || role === 'RESELLER_MANAGER';
  });
  readonly isVoiceActor = computed(() => this.user()?.role === 'VOICE_ACTOR');
  readonly isProducer = computed(() => this.user()?.role === 'PRODUCER');
  readonly isClient = computed(() => this.user()?.role === 'CLIENT');

  constructor() {
    effect(() => {
      if (!this.isBrowser) return;
      const theme = this.themeSignal();
      document.documentElement.classList.toggle('dark', theme === 'dark');
      localStorage.setItem('theme', theme);
    });
  }

  setUser(user: User | null): void {
    if (user?.role !== 'SUPER_ADMIN') this.inspection.clear();
    this.userSignal.set(user);
  }

  setLoading(loading: boolean): void {
    this.loadingSignal.set(loading);
  }

  setTheme(theme: Theme): void {
    this.themeSignal.set(theme);
  }

  toggleTheme(): void {
    this.themeSignal.update((t) => (t === 'light' ? 'dark' : 'light'));
  }

  toggleSidebar(): void {
    this.sidebarOpenSignal.update((open) => !open);
  }

  private readInitialTheme(): Theme {
    if (!this.isBrowser) return 'light';
    const stored = localStorage.getItem('theme');
    if (stored === 'dark' || stored === 'light') return stored;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
}
