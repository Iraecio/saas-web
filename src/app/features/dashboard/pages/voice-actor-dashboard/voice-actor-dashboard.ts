import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ProfessionalDashboardComponent } from '../../components/professional-dashboard/professional-dashboard';

@Component({
  selector: 'app-voice-actor-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ProfessionalDashboardComponent],
  template: `<app-professional-dashboard
    roleTitle="Locutor"
    profileRoute="/admin/profile/voice"
  />`,
})
export class VoiceActorDashboardComponent {}
