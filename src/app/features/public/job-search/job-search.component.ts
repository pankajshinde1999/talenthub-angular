import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSliderModule } from '@angular/material/slider';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatExpansionModule } from '@angular/material/expansion';
import { BreakpointObserver } from '@angular/cdk/layout';
import { JobCardComponent } from '@shared/components/job-card/job-card.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { GeolocationService, haversineKm } from '@shared/services/geolocation.service';
import { CitiesService, City } from '@shared/services/cities.service';
import { SavedJobsService } from '@shared/services/saved-jobs.service';
import { PublicJobsApi } from '../data-access/public-jobs.api';
import { JobFiltersComponent } from './job-filters/job-filters.component';
import { SearchState, activeFilterCount, parseState, toApiQuery, toParams } from './search-state';

@Component({
  selector: 'app-job-search',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSliderModule,
    MatSlideToggleModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatExpansionModule,
    JobCardComponent,
    EmptyStateComponent,
    JobFiltersComponent,
  ],
  templateUrl: './job-search.component.html',
  styleUrl: './job-search.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JobSearchComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(PublicJobsApi);
  private readonly geo = inject(GeolocationService);
  protected readonly saved = inject(SavedJobsService);

  /** Single source of truth: the URL. */
  protected readonly state = toSignal(this.route.queryParamMap.pipe(map(parseState)), {
    initialValue: parseState(this.route.snapshot.queryParamMap),
  });
  protected readonly filterCount = computed(() => activeFilterCount(this.state()));
  protected readonly needsPosition = computed(() => this.state().near && (this.state().lat == null || this.state().lng == null));

  protected readonly results = rxResource({
    params: () => (this.needsPosition() ? undefined : toApiQuery(this.state())),
    stream: ({ params }) => this.api.search(params),
  });
  protected readonly topSkills = rxResource({ stream: () => this.api.topSkills(30) });
  protected readonly cities = toSignal(inject(CitiesService).all$, { initialValue: [] as City[] });

  protected readonly locating = signal(false);
  protected readonly geoDenied = signal(false);
  protected readonly isMobile = toSignal(
    inject(BreakpointObserver).observe('(max-width: 899px)').pipe(map((r) => r.matches)),
    { initialValue: false },
  );

  protected readonly q = new FormControl('', { nonNullable: true });

  constructor() {
    // keep the search box in sync with the URL (back/forward navigation)
    effect(() => {
      const q = this.state().q;
      if (this.q.value !== q) this.q.setValue(q, { emitEvent: false });
    });
    // /jobs?near=1 without coordinates (e.g. from the home page) → ask the browser once
    effect(() => {
      if (this.needsPosition() && !this.locating() && !this.geoDenied()) this.locate();
    });
  }

  patch(p: Partial<SearchState>, resetPage = true) {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: toParams({ ...p, ...(resetPage ? { page: 1 } : {}) }),
      queryParamsHandling: 'merge',
    });
  }

  submitSearch() {
    this.patch({ q: this.q.value.trim() });
  }

  clearFilters() {
    this.patch({ skills: [], workMode: [], type: [], experience: null, minSalary: null });
  }

  onPage(e: PageEvent) {
    this.patch({ page: e.pageIndex + 1 }, false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  toggleNear(on: boolean) {
    if (!on) {
      this.patch({ near: false, lat: null, lng: null, city: null });
      return;
    }
    this.patch({ near: true });
  }

  locate() {
    this.locating.set(true);
    this.geo.current().subscribe({
      next: (pos) => {
        this.locating.set(false);
        this.geoDenied.set(false);
        const nearest = this.nearestCity(pos.lat, pos.lng);
        this.patch({ near: true, lat: pos.lat, lng: pos.lng, city: nearest?.name ?? null });
      },
      error: () => {
        this.locating.set(false);
        this.geoDenied.set(true); // fall back to the city select
      },
    });
  }

  pickCity(name: string) {
    const c = this.cities().find((x) => x.name === name);
    if (c) this.patch({ near: true, lat: c.lat, lng: c.lng, city: c.name });
  }

  setRadius(km: number) {
    this.patch({ radiusKm: km });
  }

  private nearestCity(lat: number, lng: number) {
    let best: City | null = null;
    let bestKm = Infinity;
    for (const c of this.cities()) {
      const d = haversineKm({ lat, lng }, c);
      if (d < bestKm) [best, bestKm] = [c, d];
    }
    return bestKm < 60 ? best : null;
  }
}
