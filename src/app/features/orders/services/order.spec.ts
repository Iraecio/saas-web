import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../../environments/environment';
import { ApiService } from '../../../core/services/api';
import { OrderService } from './order';

describe('OrderService line items', () => {
  let service: OrderService;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), ApiService, OrderService],
    });
    service = TestBed.inject(OrderService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('creates items JSON', () => {
    const data = { items: [{ serviceId: 's' }] };
    service.create(data).subscribe();
    const request = http.expectOne(`${environment.apiUrl}/orders`);
    expect(request.request.body).toEqual(data);
    request.flush({});
  });
  it('accepts selected item', () => {
    service.accept('o', 'i').subscribe();
    http.expectOne(`${environment.apiUrl}/orders/o/line-items/i/accept`).flush({});
  });
  it('loads item history', () => {
    service.getHistory('o', 'i').subscribe();
    http.expectOne(`${environment.apiUrl}/orders/o/line-items/i/history`).flush([]);
  });
  it('loads item pronunciations and protected audio access', () => {
    service.listPronunciations('o', 'i').subscribe();
    http.expectOne(`${environment.apiUrl}/orders/o/line-items/i/pronunciations`).flush([]);
    service.pronunciationAudioAccess('o', 'i', 'p', 'v').subscribe();
    http
      .expectOne(
        `${environment.apiUrl}/orders/o/line-items/i/pronunciations/p/versions/v/audio-access`,
      )
      .flush({ signedUrl: 'url', expiresAt: 'date' });
  });
});

describe('OrderService list', () => {
  let service: OrderService;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), ApiService, OrderService],
    });
    service = TestBed.inject(OrderService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('unwraps the paginated items returned by the API', () => {
    let result: unknown;
    service.list({ status: 'PENDING' }).subscribe((orders) => (result = orders));
    http
      .expectOne(`${environment.apiUrl}/orders?status=PENDING`)
      .flush({ items: [{ id: 'o1' }], total: 1 });
    expect(result).toEqual([{ id: 'o1' }]);
  });

  it('exposes the total for counters', () => {
    let result: unknown;
    service.page({ status: 'COMPLETED', limit: 1 }).subscribe((page) => (result = page));
    http
      .expectOne(`${environment.apiUrl}/orders?status=COMPLETED&limit=1`)
      .flush({ items: [{ id: 'o1' }], total: 12 });
    expect(result).toEqual({ items: [{ id: 'o1' }], total: 12 });
  });

  it('still accepts a plain array', () => {
    let result: unknown;
    service.list().subscribe((orders) => (result = orders));
    http.expectOne(`${environment.apiUrl}/orders`).flush([{ id: 'o1' }]);
    expect(result).toEqual([{ id: 'o1' }]);
  });
});
