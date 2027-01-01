import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/** 1–5 stars. Read-only unless `editable`; clicking the current value clears it (emits null). */
@Component({
  selector: 'app-rating-stars',
  imports: [MatIconModule],
  template: `
    <span class="stars" [class.editable]="editable()" role="group" [attr.aria-label]="'Rating ' + (value() ?? 0) + ' of 5'">
      @for (n of stars; track n) {
        @if (editable()) {
          <button
            type="button"
            (click)="pick(n)"
            (mouseenter)="hover.set(n)"
            (mouseleave)="hover.set(null)"
            [attr.aria-label]="n + ' star' + (n > 1 ? 's' : '')"
            [attr.aria-pressed]="value() === n"
          >
            <mat-icon [class.on]="n <= (hover() ?? value() ?? 0)">{{ n <= (hover() ?? value() ?? 0) ? 'star' : 'star_border' }}</mat-icon>
          </button>
        } @else {
          <mat-icon aria-hidden="true" [class.on]="n <= (value() ?? 0)">{{ n <= (value() ?? 0) ? 'star' : 'star_border' }}</mat-icon>
        }
      }
    </span>
  `,
  styles: `
    .stars { display: inline-flex; align-items: center; }
    mat-icon { font-size: var(--star-size, 16px); width: var(--star-size, 16px); height: var(--star-size, 16px); color: var(--mat-sys-outline); }
    mat-icon.on { color: #f9a825; }
    button { border: 0; background: none; padding: 1px; cursor: pointer; line-height: 0; }
    .editable { --star-size: 22px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RatingStarsComponent {
  readonly value = input<number | null>(null);
  readonly editable = input(false);
  readonly rated = output<number | null>();

  protected readonly stars = [1, 2, 3, 4, 5];
  protected readonly hover = signal<number | null>(null);

  pick(n: number) {
    this.rated.emit(this.value() === n ? null : n);
  }
}
