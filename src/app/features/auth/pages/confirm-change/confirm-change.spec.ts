import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject } from 'rxjs';
import { ApiService } from '../../../../core/services/api';
import { ConfirmChangePage } from './confirm-change';

describe('Confirmação de e-mail', () => {
  it('remove o segredo da URL e só envia após confirmação explícita, uma vez', () => {
    const token = 'b'.repeat(64);
    history.replaceState({}, '', '#' + token);
    const response = new Subject<{ state: string }>();
    const post = vi.fn(() => response);
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: ApiService, useValue: { post } }],
    });
    const fixture = TestBed.createComponent(ConfirmChangePage);
    fixture.detectChanges();
    expect(location.hash).toBe('');
    expect(post).not.toHaveBeenCalled();
    fixture.componentInstance.confirm();
    fixture.componentInstance.confirm();
    expect(post).toHaveBeenCalledWith('/network-email/confirm', { token });
    response.next({ state: 'WAITING' });
    response.complete();
    fixture.componentInstance.confirm();
    expect(post).toHaveBeenCalledTimes(1);
    expect(fixture.componentInstance.message()).toContain('outra confirmação');
  });
});
