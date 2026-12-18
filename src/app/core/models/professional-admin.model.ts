import { ProfessionalRole } from './professional.model';

export interface InspectionSession {
  id: string;
  inspectionToken: string;
  mode: 'READ_ONLY';
  target: {
    id: string;
    name: string;
    email: string;
    resellerId?: string | null;
    role: ProfessionalRole;
  };
  startedAt: string;
  expiresAt: string;
}
