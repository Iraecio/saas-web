import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NotificationService } from './notification';

function setup(platform: 'browser' | 'server' = 'browser'): NotificationService {
  TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: platform }] });
  return TestBed.inject(NotificationService);
}

describe('NotificationService', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('removes each kind after its default duration', () => {
    const service = setup();
    service.success('Salvo');
    service.error('Falhou');

    vi.advanceTimersByTime(4000);
    expect(service.notifications().map((n) => n.kind)).toEqual(['error']);

    vi.advanceTimersByTime(3000);
    expect(service.notifications()).toEqual([]);
  });

  it('reuses a visible duplicate and restarts its timer', () => {
    const service = setup();
    const first = service.error('Sem conexão');
    vi.advanceTimersByTime(6000);
    const second = service.error('Sem conexão');

    expect(second).toBe(first);
    expect(service.notifications()).toHaveLength(1);

    vi.advanceTimersByTime(6000);
    expect(service.notifications()).toHaveLength(1);
    vi.advanceTimersByTime(1000);
    expect(service.notifications()).toEqual([]);
  });

  it('keeps only the four most recent messages', () => {
    const service = setup();
    for (let i = 1; i <= 6; i++) service.info(`Mensagem ${i}`);

    expect(service.notifications().map((n) => n.message)).toEqual([
      'Mensagem 3',
      'Mensagem 4',
      'Mensagem 5',
      'Mensagem 6',
    ]);
  });

  it('holds messages while paused and resumes with the remaining time', () => {
    const service = setup();
    service.success('Enviado');
    vi.advanceTimersByTime(1000);
    service.pauseAll();

    vi.advanceTimersByTime(10_000);
    expect(service.notifications()).toHaveLength(1);

    service.resumeAll();
    vi.advanceTimersByTime(2999);
    expect(service.notifications()).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(service.notifications()).toEqual([]);
  });

  it('never schedules timers during server rendering', () => {
    const service = setup('server');
    service.success('Salvo');

    expect(vi.getTimerCount()).toBe(0);
    expect(service.notifications()).toHaveLength(1);
  });
});
