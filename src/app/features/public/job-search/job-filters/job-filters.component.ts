import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatSliderModule } from '@angular/material/slider';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatAutocompleteModule, MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { EMPLOYMENT_TYPES, TopSkill, WORK_MODES } from '@shared/models/job.models';
import { EnumLabelPipe } from '@shared/pipes/enum-label.pipe';
import { SearchState } from '../search-state';

/** Presentational filter panel: reads the current state, emits patches. */
@Component({
  selector: 'app-job-filters',
  imports: [
    MatCheckboxModule,
    MatSliderModule,
    MatSelectModule,
    MatFormFieldModule,
    MatInputModule,
    MatAutocompleteModule,
    MatChipsModule,
    MatIconModule,
    MatButtonModule,
    EnumLabelPipe,
  ],
  templateUrl: './job-filters.component.html',
  styleUrl: './job-filters.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JobFiltersComponent {
  readonly state = input.required<SearchState>();
  readonly topSkills = input<TopSkill[]>([]);
  readonly changed = output<Partial<SearchState>>();
  readonly cleared = output<void>();

  protected readonly workModes = WORK_MODES;
  protected readonly types = EMPLOYMENT_TYPES;
  protected readonly salaries = [300000, 600000, 1000000, 1500000, 2000000, 3000000];
  protected readonly skillQuery = signal('');
  protected readonly skillOptions = computed(() => {
    const q = this.skillQuery().trim().toLowerCase();
    const chosen = new Set(this.state().skills);
    return this.topSkills()
      .map((s) => s.skill)
      .filter((s) => !chosen.has(s) && (!q || s.includes(q)));
  });

  toggle(key: 'workMode' | 'type', value: string, checked: boolean) {
    const current = this.state()[key];
    this.changed.emit({ [key]: checked ? [...current, value] : current.filter((v) => v !== value) });
  }

  setExperience(v: number) {
    this.changed.emit({ experience: v });
  }

  addSkill(raw: string, input?: HTMLInputElement) {
    const skill = raw.trim().toLowerCase();
    if (input) input.value = '';
    this.skillQuery.set('');
    if (!skill || this.state().skills.includes(skill)) return;
    this.changed.emit({ skills: [...this.state().skills, skill] });
  }

  onSkillSelected(e: MatAutocompleteSelectedEvent, input: HTMLInputElement) {
    this.addSkill(String(e.option.value), input);
  }

  removeSkill(skill: string) {
    this.changed.emit({ skills: this.state().skills.filter((s) => s !== skill) });
  }

  salaryLabel(v: number) {
    return `₹${v / 100000}L+`;
  }
}
