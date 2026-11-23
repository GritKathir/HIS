import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { IonButton } from '@ionic/angular';

import { PressDirective } from './press.directive';

@Component({
  selector: 'app-expandable-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonButton, PressDirective],
  template: `
    <section class="his-metric">
      <div class="expandable-heading">
        <h2>{{ title() }}</h2>
        <ion-button
          appPress
          type="button"
          fill="clear"
          (click)="open.update((value) => !value)"
          [attr.aria-expanded]="open()"
        >
          {{ open() ? 'Hide' : 'Show' }}
        </ion-button>
      </div>
      <div class="expandable-panel" [class.is-open]="open()">
        <div class="expandable-inner">
          <ng-content />
        </div>
      </div>
    </section>
  `,
  styles: `
    .expandable-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    h2 {
      margin: 0;
      font-family: var(--his-font-display);
      font-size: var(--his-text-lg);
    }
  `,
})
export class ExpandableCardComponent {
  readonly title = input.required<string>();
  readonly open = signal(false);
}
