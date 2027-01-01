import { Directive, TemplateRef, ViewContainerRef, effect, inject, input } from '@angular/core';
import { AuthStore } from '@core/auth/auth.store';
import { Role } from '@core/auth/auth.models';

/** `<button *appHasRole="['RECRUITER']">…</button>` — UX only, the API enforces roles. */
@Directive({ selector: '[appHasRole]' })
export class HasRoleDirective {
  readonly appHasRole = input.required<Role[]>();
  private readonly tpl = inject(TemplateRef<unknown>);
  private readonly vcr = inject(ViewContainerRef);
  private readonly store = inject(AuthStore);
  private shown = false;

  constructor() {
    effect(() => {
      const allowed = this.store.hasAnyRole(...this.appHasRole());
      if (allowed && !this.shown) {
        this.vcr.createEmbeddedView(this.tpl);
        this.shown = true;
      }
      if (!allowed && this.shown) {
        this.vcr.clear();
        this.shown = false;
      }
    });
  }
}
