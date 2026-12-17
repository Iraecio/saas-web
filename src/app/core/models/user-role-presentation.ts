import { UserRole } from './user.model';

/** Rótulo único de cada papel em toda a interface. */
export const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: 'Superadmin',
  ADMIN: 'Administrador',
  RESELLER: 'Revendedor',
  RESELLER_MANAGER: 'Gerente de revenda',
  VOICE_ACTOR: 'Locutor',
  PRODUCER: 'Produtor',
  CLIENT: 'Cliente',
};

export function roleLabel(role: UserRole | null | undefined): string {
  return role ? (ROLE_LABELS[role] ?? role) : '';
}
