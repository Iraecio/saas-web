import { ProfessionalRole } from './professional.model';

export interface InspectionSession {
  id: string;
  inspectionToken: string;
  mode: 'READ_ONLY';
  target: { id: string; name: string; role: ProfessionalRole };
  startedAt: string;
  expiresAt: string;
}
