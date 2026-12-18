import { User } from '../../../../core/models/user.model';

export interface Member extends User {
  isActive: boolean;
  networkBlocked?: boolean;
  platformBlocked?: boolean;
  profileId: string | null;
  scope: 'GLOBAL' | 'PARTICULAR' | null;
  resellerName: string | null;
  verificationStatus: string | null;
  activeOrders: number | null;
  availableCredits?: number | null;
  bio?: string | null;
  accent?: string | null;
  languages?: string[];
}

export interface Directory {
  total: number;
  blocked: number;
  voices: number;
  producers: number;
  global: number;
  page: number;
  totalPages: number;
  items: Member[];
}

export interface MemberDetail {
  user: Member;
  orders?: { id: string; status: string; createdAt: string }[];
  wallet?: {
    availableCredits: number;
    frozenCredits: number;
    totalSpent: number;
    totalReceived: number;
  } | null;
  audit?: {
    id: string;
    actorId: string;
    actionKey: string;
    allowed: boolean | null;
    createdAt: string;
  }[];
}

export const verificationLabels: Record<string, string> = {
  PENDING: 'Pendente',
  VERIFIED: 'Verificado',
  APPROVED: 'Aprovado',
  REJECTED: 'Rejeitado',
};
