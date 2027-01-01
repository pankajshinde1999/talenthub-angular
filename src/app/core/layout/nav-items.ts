export interface NavItem {
  label: string;
  icon: string;
  route: string;
  /** exact match for the active highlight (dashboard roots) */
  exact?: boolean;
}

export const CANDIDATE_NAV: NavItem[] = [
  { label: 'Dashboard', icon: 'dashboard', route: '/candidate', exact: true },
  { label: 'Profile & résumé', icon: 'badge', route: '/candidate/profile' },
  { label: 'My applications', icon: 'assignment', route: '/candidate/applications' },
  { label: 'Saved jobs', icon: 'favorite', route: '/candidate/saved' },
  { label: 'Interviews', icon: 'event', route: '/candidate/interviews' },
];

export const RECRUITER_NAV: NavItem[] = [
  { label: 'Dashboard', icon: 'dashboard', route: '/recruiter', exact: true },
  { label: 'Jobs', icon: 'work', route: '/recruiter/jobs' },
  { label: 'Interviews', icon: 'calendar_month', route: '/recruiter/interviews' },
  { label: 'Company profile', icon: 'business', route: '/recruiter/company' },
];

export const ADMIN_NAV: NavItem[] = [
  { label: 'Overview', icon: 'insights', route: '/admin', exact: true },
  { label: 'Companies', icon: 'verified', route: '/admin/companies' },
  { label: 'Jobs', icon: 'work', route: '/admin/jobs' },
  { label: 'Users', icon: 'group', route: '/admin/users' },
  { label: 'Email outbox', icon: 'outbox', route: '/admin/emails' },
];
