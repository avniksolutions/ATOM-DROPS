export type Role = 'CUSTOMER' | 'SELLER' | 'REPAIRER' | 'ADMIN';
export type UserStatus = 'ACTIVE' | 'PENDING' | 'REJECTED' | 'SUSPENDED';

export interface User {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  role: Role;
  status: UserStatus;
  tenantId: number | null;
  businessName: string | null;
  district: string | null;
  expertise: string | null;
  avatarUrl: string | null;
  reviewNote: string | null;
  hasPassword: boolean;
  googleLinked: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export interface RegisterData {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
  role: Exclude<Role, 'ADMIN'>;
  businessName?: string;
  district?: string;
  expertise?: string;
}

export type GoogleExtra = Partial<Omit<RegisterData, 'fullName' | 'email' | 'password'>>;

/** Where a signed-in user belongs. Accounts that are not ACTIVE only see their status page. */
export function homePathFor(user: User): string {
  if (user.role === 'ADMIN') return '/admin';
  if (user.status !== 'ACTIVE') return '/account/status';
  return `/dashboard/${user.role.toLowerCase()}`;
}
