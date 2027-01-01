export type WorkMode = 'ONSITE' | 'REMOTE' | 'HYBRID';
export type EmploymentType = 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP';
export type JobStatus = 'DRAFT' | 'OPEN' | 'PAUSED' | 'CLOSED';
export type CompanySize = '1-10' | '11-50' | '51-200' | '201-1000' | '1000+';

export const WORK_MODES: WorkMode[] = ['ONSITE', 'HYBRID', 'REMOTE'];
export const EMPLOYMENT_TYPES: EmploymentType[] = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP'];
export const COMPANY_SIZES: CompanySize[] = ['1-10', '11-50', '51-200', '201-1000', '1000+'];

export interface CompanySummary {
  name: string;
  slug: string;
  /** Relative to the API base (`/files/logos/x.png`) — use the `apiUrl` pipe. */
  logoUrl: string | null;
  isVerified?: boolean;
}

export interface JobCard {
  id: string;
  title: string;
  slug: string;
  company: CompanySummary;
  location: { city: string };
  distanceMeters?: number;
  workMode: WorkMode;
  employmentType: EmploymentType;
  experience: { min: number; max: number };
  salary?: { min: number; max: number };
  skills: string[];
  status: JobStatus;
  publishedAt: string | null;
  applicationDeadline: string | null;
  isSaved?: boolean;
  /** Phase 3 */
  appliedAt?: string | null;
}

export interface JobDetail extends Omit<JobCard, 'location' | 'company'> {
  description: string;
  openings: number;
  location: { city: string; state: string | null; lat: number; lng: number };
  company: CompanySummary & { industry: string | null; size: CompanySize | null; website: string | null };
  acceptingApplications: boolean;
}

export interface TopSkill {
  skill: string;
  jobs: number;
}

export interface Company {
  id: string;
  name: string;
  slug: string;
  website: string | null;
  industry: string;
  size: CompanySize;
  description: string | null;
  city: string | null;
  logoUrl: string | null;
  locations: { city: string; lat: number; lng: number }[];
  isVerified: boolean;
  createdAt: string;
}

export interface CompanyPage extends Company {
  openJobs: JobCard[];
}

/** Query of the public search — mirrors GET /jobs (all values are URL-friendly strings/numbers). */
export interface JobSearchQuery {
  q?: string;
  skills?: string;
  workMode?: string;
  type?: string;
  experience?: number;
  minSalary?: number;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  page?: number;
  limit?: number;
}
