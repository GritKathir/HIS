import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IonButton } from '@ionic/angular';

@Component({
  selector: 'app-error-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonButton],
  template: `
    <section class="his-state" role="alert">
      <h2>{{ title() }}</h2>
      <p>{{ message() }}</p>
      <ion-button type="button" (click)="retry.emit()">Try again</ion-button>
    </section>
  `,
})
export class ErrorStateComponent {
  readonly title = input('Unable to load');
  readonly message = input.required<string>();
  readonly retry = output<void>();
}
