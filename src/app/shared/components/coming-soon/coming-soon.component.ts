import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { PageHeaderComponent } from '../page-header/page-header.component';

/**
 * Placeholder for screens scheduled in a later phase (see DEVELOPMENT_TRACKER.md).
 * Route `data` → inputs via withComponentInputBinding(): { title, phase, description }.
 */
@Component({
  selector: 'app-coming-soon',
  imports: [MatCardModule, MatIconModule, PageHeaderComponent],
  templateUrl: './coming-soon.component.html',
  styleUrl: './coming-soon.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComingSoonComponent {
  readonly title = input('Coming soon');
  readonly phase = input<number>();
  readonly description = input<string>();
}
