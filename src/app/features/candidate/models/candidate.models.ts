export type SkillLevel = 'BEGINNER' | 'INTERMEDIATE' | 'EXPERT';
export const SKILL_LEVELS: SkillLevel[] = ['BEGINNER', 'INTERMEDIATE', 'EXPERT'];

export interface ProfileSkill {
  name: string;
  level: SkillLevel;
}

export interface Experience {
  company: string;
  title: string;
  /** yyyy-mm-dd */
  from: string;
  to: string | null;
  current: boolean;
  description: string | null;
}

export interface Education {
  institution: string;
  degree: string;
  field: string | null;
  startYear: number;
  endYear: number | null;
}

export interface ResumeMeta {
  originalName: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface CandidateProfile {
  userId: string;
  fullName: string | null;
  email: string | null;
  emailVerified: boolean;
  headline: string | null;
  phone: string | null;
  location: { city: string; lat: number | null; lng: number | null } | null;
  skills: ProfileSkill[];
  totalExperienceYears: number | null;
  experience: Experience[];
  education: Education[];
  resume: ResumeMeta | null;
  expectedSalary: number | null;
  noticePeriodDays: number | null;
  openToWork: boolean;
  updatedAt: string;
}

export type ProfilePayload = Omit<CandidateProfile, 'userId' | 'fullName' | 'email' | 'emailVerified' | 'resume' | 'updatedAt' | 'totalExperienceYears' | 'location'> & {
  location: { city: string; lat?: number; lng?: number } | null;
};

export type CompletenessSection = 'headline' | 'phone' | 'location' | 'skills' | 'experience' | 'education' | 'resume' | 'preferences';

export interface Completeness {
  percent: number;
  missing: CompletenessSection[];
}

export const SECTION_LABELS: Record<CompletenessSection, string> = {
  headline: 'Add a headline',
  phone: 'Add your mobile number',
  location: 'Add your city',
  skills: 'Add at least 3 skills',
  experience: 'Add work experience',
  education: 'Add education',
  resume: 'Upload your résumé',
  preferences: 'Set your expected salary',
};
