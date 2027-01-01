import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Read-only skill chips; shows the first `max` and a "+N" counter. Highlights skills in `highlight`. */
@Component({
  selector: 'app-skill-chips',
  templateUrl: './skill-chips.component.html',
  styleUrl: './skill-chips.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SkillChipsComponent {
  readonly skills = input.required<string[]>();
  readonly max = input(5);
  readonly highlight = input<string[]>([]);

  protected readonly visible = computed(() => this.skills().slice(0, this.max()));
  protected readonly rest = computed(() => Math.max(0, this.skills().length - this.max()));
  protected readonly highlighted = computed(() => new Set(this.highlight().map((s) => s.toLowerCase())));
}
