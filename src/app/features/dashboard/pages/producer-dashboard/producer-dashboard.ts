import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ProfessionalDashboardComponent } from '../../components/professional-dashboard/professional-dashboard';

@Component({
  selector: 'app-producer-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ProfessionalDashboardComponent],
  template: `<app-professional-dashboard
    roleTitle="Produtor"
    profileRoute="/admin/profile/producer"
  />`,
})
export class ProducerDashboardComponent {}
