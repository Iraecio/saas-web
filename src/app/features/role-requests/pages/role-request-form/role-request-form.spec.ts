import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, Subject } from 'rxjs';
import { expect, it, vi } from 'vitest';
import { ApiService } from '../../../../core/services/api';
import { AppStateService } from '../../../../core/services/app-state';
import { AccessPolicyService } from '../../../../core/services/access-policy';
import { RoleRequestService } from '../../services/role-request';
import { RoleRequestFormComponent } from './role-request-form';

it('ativa cliente sem justificativa nem solicitação profissional e atualiza a sessão', () => {
  const api = {
    get: vi.fn(() => of({ clientChoice: true })),
    post: vi.fn(() => of({ resellerId: 'rede' })),
  };
  const state = {
    user: () => ({ id: 'cliente', role: 'CLIENT' }),
    isProfessionalApplicant: () => true,
    setUser: vi.fn(),
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: ApiService, useValue: api },
      { provide: AppStateService, useValue: state },
      {
        provide: AccessPolicyService,
        useValue: { blockedByPolicy: () => false, refresh: new Subject<void>() },
      },
      { provide: RoleRequestService, useValue: {} },
    ],
  });
  const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  const fixture = TestBed.createComponent(RoleRequestFormComponent);
  fixture.detectChanges();
  const page: HTMLElement = fixture.nativeElement;
  const choices = page.querySelectorAll<HTMLInputElement>('input[type=radio]');
  expect(choices.length).toBe(4);
  choices[0].click();
  fixture.detectChanges();
  expect(page.textContent).not.toContain('Justificativa');
  page.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
  expect(api.post).toHaveBeenCalledWith('/registration-policy/activate-client', {});
  expect(state.setUser).toHaveBeenCalledWith({ ...state.user(), resellerId: 'rede' });
  expect(navigate).toHaveBeenCalledWith(['/admin/dashboard/client'], { replaceUrl: true });
});
