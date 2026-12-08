import { Component, input } from '@angular/core';
import { discs } from './rules';
import type { Disc } from './rules';

@Component({
  selector: 'app-disc',
  template: '<span class="disc" [class]="' + "'disc-' + kind()" + '" role="img" [attr.aria-label]="design().name">{{ design().emoji }}</span>',
})
export class DiscPiece {
  readonly kind = input.required<Disc>();
  readonly design = () => discs[this.kind()];
}
