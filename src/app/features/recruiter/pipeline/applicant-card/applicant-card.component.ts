import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { BoardCard } from '@shared/models/application.models';
import { RatingStarsComponent } from '@shared/components/rating-stars/rating-stars.component';
import { TimeAgoPipe } from '@shared/pipes/time-ago.pipe';

/** Presentational Kanban card. Drag handling lives on the host (cdkDrag) in the pipeline page. */
@Component({
  selector: 'app-applicant-card',
  imports: [MatIconModule, MatCheckboxModule, RatingStarsComponent, TimeAgoPipe],
  templateUrl: './applicant-card.component.html',
  styleUrl: './applicant-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'button',
    tabindex: '0',
    '[attr.aria-label]': '"Open " + card().candidate.fullName',
    '[class.selected]': 'selected()',
    '(click)': 'open.emit()',
    '(keydown.enter)': 'open.emit()',
  },
})
export class ApplicantCardComponent {
  readonly card = input.required<BoardCard>();
  readonly selectable = input(false);
  readonly selected = input(false);
  readonly open = output<void>();
  readonly selectToggle = output<boolean>();
}
