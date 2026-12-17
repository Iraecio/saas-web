import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-brand-mark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'brand-mark' },
  template: `
    @if (compact()) {
      <img
        class="brand-mark__symbol"
        src="brand/simbolo-123voz-160.webp"
        alt="123VOZ"
        width="160"
        height="147"
      />
    } @else {
      <img
        class="brand-mark__logo"
        [src]="prominent() ? 'brand/logo-123voz-gradiente-640.webp' : 'brand/logo-123voz-640.webp'"
        [attr.fetchpriority]="prominent() ? 'high' : null"
        alt="123VOZ"
        width="640"
        height="213"
      />
    }
  `,
})
export class BrandMarkComponent {
  readonly compact = input(false);
  readonly prominent = input(false);
}
