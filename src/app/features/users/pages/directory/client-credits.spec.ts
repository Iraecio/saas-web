import { TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import { ApiService } from '../../../../core/services/api';
import { UiDialogService } from '../../../../shared/ui/dialog/dialog';
import { ClientCredits } from './client-credits';

describe('Créditos da revenda', () => {
  function setup(available: number) {
    const result = new Subject<unknown>();
    const api = {
      get: vi.fn(() => of({ available, reserved: 0, history: [] })),
      post: vi.fn(() => result),
    };
    const dialog = { confirm: vi.fn(() => of(true)) };
    TestBed.configureTestingModule({
      providers: [
        { provide: ApiService, useValue: api },
        { provide: UiDialogService, useValue: dialog },
      ],
    });
    const fixture = TestBed.createComponent(ClientCredits);
    fixture.componentRef.setInput('client', { id: 'client', email: 'client@example.test' });
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.reason = 'Atendimento';
    return { component, api, result, dialog };
  }
  it('permite particulares sem estoque e bloqueia cliques repetidos', () => {
    const { component, api, result } = setup(0);
    component.amount = 40;
    component.submit();
    component.submit();
    expect(api.post).toHaveBeenCalledTimes(1);
    expect(api.post).toHaveBeenCalledWith(
      '/reseller/credits/clients/client',
      expect.objectContaining({ kind: 'PARTICULAR', amount: 40, requestId: expect.any(String) }),
    );
    result.next({});
    result.complete();
    expect(component.busy()).toBe(false);
    expect(api.get).toHaveBeenCalledTimes(2);
  });
  it('só aceita quantidades inteiras positivas até o estoque global disponível', () => {
    const { component, api, dialog } = setup(1000);
    component.kind = 'GLOBAL';
    for (const amount of [-1, 0, 1.5, 1001]) {
      component.amount = amount;
      component.submit();
    }
    expect(dialog.confirm).not.toHaveBeenCalled();
    component.amount = 1000;
    component.submit();
    expect(api.post).toHaveBeenCalledWith(
      '/reseller/credits/clients/client',
      expect.objectContaining({ kind: 'GLOBAL', amount: 1000 }),
    );
  });
});
