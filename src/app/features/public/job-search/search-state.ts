import { ParamMap, Params } from '@angular/router';
import { JobSearchQuery } from '@shared/models/job.models';

/** Everything the search page shows lives in the URL: /jobs?q=&skills=&workMode=&near=1&lat=&lng=&radiusKm=25 */
export interface SearchState {
  q: string;
  skills: string[];
  workMode: string[];
  type: string[];
  experience: number | null;
  minSalary: number | null;
  near: boolean;
  lat: number | null;
  lng: number | null;
  radiusKm: number;
  city: string | null;
  page: number;
  limit: number;
}

const list = (v: string | null) => (v ? v.split(',').map((x) => x.trim()).filter(Boolean) : []);
const num = (v: string | null) => (v == null || v === '' || Number.isNaN(+v) ? null : +v);

export function parseState(p: ParamMap): SearchState {
  return {
    q: p.get('q') ?? '',
    skills: list(p.get('skills')),
    workMode: list(p.get('workMode')),
    type: list(p.get('type')),
    experience: num(p.get('experience')),
    minSalary: num(p.get('minSalary')),
    near: p.get('near') === '1',
    lat: num(p.get('lat')),
    lng: num(p.get('lng')),
    radiusKm: Math.min(100, Math.max(5, num(p.get('radiusKm')) ?? 25)),
    city: p.get('city'),
    page: Math.max(1, num(p.get('page')) ?? 1),
    limit: 10,
  };
}

/** State → query params (empty values are dropped so URLs stay short). */
export function toParams(s: Partial<SearchState>): Params {
  const out: Params = {};
  const put = (k: string, v: unknown) => {
    if (v === null || v === undefined || v === '' || v === false || (Array.isArray(v) && v.length === 0)) out[k] = null;
    else out[k] = Array.isArray(v) ? v.join(',') : v === true ? 1 : v;
  };
  for (const [k, v] of Object.entries(s)) if (k !== 'limit') put(k, v);
  if (s.page === 1) out['page'] = null;
  return out;
}

/** State → API query. lat/lng only when "near me" is on and a position is known. */
export function toApiQuery(s: SearchState): JobSearchQuery {
  const geo = s.near && s.lat != null && s.lng != null;
  return {
    q: s.q || undefined,
    skills: s.skills.join(',') || undefined,
    workMode: s.workMode.join(',') || undefined,
    type: s.type.join(',') || undefined,
    experience: s.experience ?? undefined,
    minSalary: s.minSalary ?? undefined,
    ...(geo ? { lat: s.lat!, lng: s.lng!, radiusKm: s.radiusKm } : {}),
    page: s.page,
    limit: s.limit,
  };
}

export const activeFilterCount = (s: SearchState) =>
  s.skills.length + s.workMode.length + s.type.length + (s.experience != null ? 1 : 0) + (s.minSalary != null ? 1 : 0);
