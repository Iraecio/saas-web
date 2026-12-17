import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export type NotificationKind = 'success' | 'error' | 'info' | 'warning';

export interface Notification {
  id: number;
  kind: NotificationKind;
  message: string;
}

interface Timer {
  handle: ReturnType<typeof setTimeout> | null;
  remaining: number;
  startedAt: number;
}

/** Erros ficam mais tempo na tela: o usuário precisa ler e decidir o que fazer. */
const DEFAULT_TTL: Record<NotificationKind, number> = {
  success: 4000,
  info: 4000,
  warning: 6000,
  error: 7000,
};

const MAX_VISIBLE = 4;

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly listSignal = signal<Notification[]>([]);
  private readonly timers = new Map<number, Timer>();
  private nextId = 1;

  readonly notifications = this.listSignal.asReadonly();

  show(kind: NotificationKind, message: string, ttlMs = DEFAULT_TTL[kind]): number {
    // A mesma mensagem disparada de novo (ex.: interceptor e página) só reinicia o prazo.
    const duplicate = this.listSignal().find((n) => n.kind === kind && n.message === message);
    if (duplicate) {
      this.schedule(duplicate.id, ttlMs);
      return duplicate.id;
    }

    const id = this.nextId++;
    this.listSignal.update((list) => {
      const next = [...list, { id, kind, message }];
      const overflow = next.slice(0, Math.max(0, next.length - MAX_VISIBLE));
      overflow.forEach((n) => this.clearTimer(n.id));
      return next.slice(-MAX_VISIBLE);
    });
    this.schedule(id, ttlMs);
    return id;
  }

  success(message: string, ttlMs?: number) {
    return this.show('success', message, ttlMs);
  }

  error(message: string, ttlMs?: number) {
    return this.show('error', message, ttlMs);
  }

  info(message: string, ttlMs?: number) {
    return this.show('info', message, ttlMs);
  }

  warning(message: string, ttlMs?: number) {
    return this.show('warning', message, ttlMs);
  }

  dismiss(id: number): void {
    this.clearTimer(id);
    this.listSignal.update((list) => list.filter((n) => n.id !== id));
  }

  /** Pausa todos os prazos: ponteiro ou foco sobre os toasts, ou aba oculta. */
  pauseAll(): void {
    const now = Date.now();
    for (const timer of this.timers.values()) {
      if (!timer.handle) continue;
      clearTimeout(timer.handle);
      timer.handle = null;
      timer.remaining = Math.max(0, timer.remaining - (now - timer.startedAt));
    }
  }

  resumeAll(): void {
    for (const [id, timer] of this.timers) {
      if (timer.handle) continue;
      this.schedule(id, Math.max(timer.remaining, 1500));
    }
  }

  private schedule(id: number, ttlMs: number): void {
    this.clearTimer(id);
    // No servidor não há quem leia o toast, e um timer pendente atrasaria o SSR.
    if (!this.isBrowser || ttlMs <= 0) return;
    this.timers.set(id, {
      handle: setTimeout(() => this.dismiss(id), ttlMs),
      remaining: ttlMs,
      startedAt: Date.now(),
    });
  }

  private clearTimer(id: number): void {
    const timer = this.timers.get(id);
    if (timer?.handle) clearTimeout(timer.handle);
    this.timers.delete(id);
  }
}
