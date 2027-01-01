export type Role = 'ADMIN' | 'RECRUITER' | 'CANDIDATE';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  roles: Role[];
  permissions?: string[];
  /** Recruiters only. */
  companyId: string | null;
  emailVerified: boolean;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  user: AuthUser;
}

export interface RegisterCandidateRequest {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
}

export type CompanySize = '1-10' | '11-50' | '51-200' | '201-1000' | '1000+';

export interface RegisterRecruiterRequest {
  fullName: string;
  email: string;
  password: string;
  company: { name: string; website?: string; industry: string; size: CompanySize; city: string };
}

export interface RegisterResponse {
  id: string;
  email: string;
  emailVerified: boolean;
  companyId?: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

/** Landing page per role after login. */
export function homeFor(user: AuthUser | null): string {
  if (!user) return '/';
  if (user.roles.includes('ADMIN')) return '/admin';
  if (user.roles.includes('RECRUITER')) return '/recruiter';
  if (user.roles.includes('CANDIDATE')) return '/candidate';
  return '/';
}
