import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-brand-mark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'brand-mark' },
  template: `
    @if (compact()) {
      <img
        class="brand-mark__symbol"
        src="brand/simbolo-123voz.png"
        alt="123VOZ"
        width="836"
        height="768"
      />
    } @else {
      <img
        class="brand-mark__logo"
        [src]="prominent() ? 'brand/logo-123voz-gradiente.webp' : 'brand/logo-123voz.webp'"
        alt="123VOZ"
        width="2172"
        height="724"
      />
    }
  `,
})
export class BrandMarkComponent {
  readonly compact = input(false);
  readonly prominent = input(false);
}
