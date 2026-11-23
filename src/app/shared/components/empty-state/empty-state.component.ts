import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="his-state">
      <h2>{{ title() }}</h2>
      <p>{{ message() }}</p>
    </section>
  `,
})
export class EmptyStateComponent {
  readonly title = input('Nothing here');
  readonly message = input.required<string>();
}
