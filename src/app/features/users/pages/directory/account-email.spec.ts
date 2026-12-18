import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ApiService } from '../../../../core/services/api';
import { AccessPolicyService } from '../../../../core/services/access-policy';
import { UiDialogService } from '../../../../shared/ui/dialog/dialog';
import { AccountEmail } from './account-email';

describe('Troca de e-mail da rede', () => {
  function setup(platform = false) {
    const get = vi.fn(() => of({ confirmed: false, pending: null }));
    const post = vi.fn(() => of({ requested: true }));
    TestBed.configureTestingModule({
      providers: [
        { provide: ApiService, useValue: { get, post } },
        { provide: AccessPolicyService, useValue: { blockedByPolicy: () => false } },
        { provide: UiDialogService, useValue: { confirm: () => of(true) } },
      ],
    });
    const fixture = TestBed.createComponent(AccountEmail);
    fixture.componentRef.setInput('member', { id: 'abc', email: 'a@example.test' });
    fixture.componentRef.setInput('platform', platform);
    fixture.detectChanges();
    return { fixture, post, component: fixture.componentInstance };
  }
  it('reenvia apenas ao endereço cadastrado e solicita troca com referência', () => {
    const { component, post, fixture } = setup();
    expect(fixture.nativeElement.textContent).toContain('Reenviar confirmação');
    component.act('resend');
    expect(post).toHaveBeenCalledWith('/network-email/abc/resend', {});
    component.address = 'Novo@example.test';
    component.reason = 'suporte';
    component.act('request');
    expect(post).toHaveBeenCalledWith('/network-email/abc/request', {
      newEmail: 'novo@example.test',
      manual: false,
      reason: 'suporte',
    });
  });
  it.each([true, false])(
    'somente superadmin pode confirmar identidade: plataforma=%s',
    (platform) => {
      const { fixture, component } = setup(platform);
      component.status.set({
        pending: {
          id: 'x',
          state: 'WAITING',
          newEmail: 'n@example.test',
          manual: true,
          newConfirmed: true,
          oldConfirmed: false,
          expiresAt: new Date().toISOString(),
        },
      });
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent.includes('Registrar verificação')).toBe(platform);
    },
  );
});
