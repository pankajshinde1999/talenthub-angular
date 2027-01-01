import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { apiUrl } from '@shared/pipes/api-url.pipe';

/** Company logo with an initials fallback (no logo uploaded, or the image failed to load). */
@Component({
  selector: 'app-company-logo',
  imports: [NgOptimizedImage],
  templateUrl: './company-logo.component.html',
  styleUrl: './company-logo.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.--size.px]': 'size()' },
})
export class CompanyLogoComponent {
  readonly name = input.required<string>();
  readonly logoUrl = input<string | null>(null);
  readonly size = input(44);

  protected readonly failed = signal(false);
  protected readonly src = computed(() => apiUrl(this.logoUrl()));
  protected readonly initials = computed(() =>
    this.name()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join(''),
  );
}
