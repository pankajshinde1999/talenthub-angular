import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { NotificationService } from '@core/services/notification.service';
import { apiErrorMessage } from '@core/utils/api-error';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { CompanyLogoComponent } from '@shared/components/company-logo/company-logo.component';
import { IstDatePipe } from '@shared/pipes/ist-date.pipe';
import { AdminApi } from '../data-access/admin.api';

type Filter = 'false' | 'true' | 'all';

@Component({
  selector: 'app-admin-companies',
  imports: [
    RouterLink,
    ReactiveFormsModule,
    MatTableModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressBarModule,
    PageHeaderComponent,
    EmptyStateComponent,
    CompanyLogoComponent,
    IstDatePipe,
  ],
  templateUrl: './admin-companies.component.html',
  styleUrl: '../admin-table.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminCompaniesComponent {
  private readonly api = inject(AdminApi);
  private readonly notify = inject(NotificationService);

  protected readonly columns = ['company', 'owner', 'industry', 'created', 'status', 'actions'];
  protected readonly filter = signal<Filter>('false'); // pending verification first
  protected readonly search = signal('');
  protected readonly page = signal(1);
  protected readonly busyId = signal<string | null>(null);
  protected readonly searchCtrl = new FormControl('', { nonNullable: true });

  protected readonly companies = rxResource({
    params: () => ({ verified: this.filter(), search: this.search(), page: this.page() }),
    stream: ({ params }) =>
      this.api.companies({
        verified: params.verified === 'all' ? undefined : params.verified,
        search: params.search || undefined,
        page: params.page,
        limit: 20,
      }),
  });

  constructor() {
    this.searchCtrl.valueChanges.pipe(debounceTime(400), distinctUntilChanged(), takeUntilDestroyed()).subscribe((s) => {
      this.page.set(1);
      this.search.set(s.trim());
    });
  }

  setFilter(f: Filter) {
    this.filter.set(f);
    this.page.set(1);
  }

  setVerified(id: string, isVerified: boolean) {
    this.busyId.set(id);
    this.api.verifyCompany(id, isVerified).subscribe({
      next: (c) => {
        this.busyId.set(null);
        this.notify.success(isVerified ? `${c.name} verified — recruiters notified` : `${c.name} marked unverified`);
        this.companies.reload();
      },
      error: (err) => {
        this.busyId.set(null);
        this.notify.error(apiErrorMessage(err));
      },
    });
  }

  onPage(e: PageEvent) {
    this.page.set(e.pageIndex + 1);
  }
}
