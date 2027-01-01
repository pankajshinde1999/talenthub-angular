import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { JobCard } from '@shared/models/job.models';
import { TimeAgoPipe } from '@shared/pipes/time-ago.pipe';
import { SalaryRangePipe } from '@shared/pipes/salary-range.pipe';
import { DistancePipe } from '@shared/pipes/distance.pipe';
import { EnumLabelPipe } from '@shared/pipes/enum-label.pipe';
import { CompanyLogoComponent } from '../company-logo/company-logo.component';
import { SkillChipsComponent } from '../skill-chips/skill-chips.component';

/** Presentational job card. The parent decides what "save" does (see SavedJobsService). */
@Component({
  selector: 'app-job-card',
  imports: [
    RouterLink,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    TimeAgoPipe,
    SalaryRangePipe,
    DistancePipe,
    EnumLabelPipe,
    CompanyLogoComponent,
    SkillChipsComponent,
  ],
  templateUrl: './job-card.component.html',
  styleUrl: './job-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JobCardComponent {
  readonly job = input.required<JobCard>();
  readonly saved = input(false);
  readonly showSave = input(true);
  readonly highlightSkills = input<string[]>([]);
  readonly saveToggle = output<void>();
}
