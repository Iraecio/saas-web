import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AppStateService } from '../services/app-state';
import { professionalApplicantGuard } from './professional-applicant.guard';

@Component({ imports: [RouterOutlet], template: '<router-outlet />' })
class Panel {}

@Component({ template: '' })
class Page {}

describe('professionalApplicantGuard', () => {
  const user = { id: 'client', email: 'client@example.test', role: 'CLIENT' as const };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: 'admin',
            component: Panel,
            canActivateChild: [professionalApplicantGuard],
            children: [
              { path: 'wallet', component: Page },
              {
                path: 'role-requests',
                children: [
                  { path: 'new', component: Page },
                  { path: 'my', component: Page },
                ],
              },
            ],
          },
        ]),
      ],
    });
  });

  it('redirects a direct registration to the application and allows its history', async () => {
    TestBed.inject(AppStateService).setUser({ ...user, resellerId: null });
    const harness = await RouterTestingHarness.create('/admin/wallet');
    const router = TestBed.inject(Router);
    expect(router.url).toBe('/admin/role-requests/new');

    await harness.navigateByUrl('/admin/role-requests/my');
    expect(router.url).toBe('/admin/role-requests/my');
  });

  it('preserves a reseller customer’s access to the wallet', async () => {
    TestBed.inject(AppStateService).setUser({ ...user, resellerId: 'reseller' });
    await RouterTestingHarness.create('/admin/wallet');
    expect(TestBed.inject(Router).url).toBe('/admin/wallet');
  });
});
