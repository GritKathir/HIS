import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-motion-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'motion-modal-host' },
  template: `
    @if (open()) {
      <div
        class="motion-modal"
        [class.motion-modal-sheet]="presentation() === 'sheet'"
        animate.enter="motion-fade-enter"
        animate.leave="motion-fade-leave"
      >
        <button type="button" class="motion-modal-scrim" aria-label="Close" (click)="closed.emit()"></button>
        <div
          class="motion-modal-panel"
          role="dialog"
          aria-modal="true"
          [attr.aria-label]="label()"
          [animate.enter]="presentation() === 'sheet' ? 'motion-sheet-enter' : 'motion-scale-enter'"
          (keydown.escape)="closed.emit()"
        >
          <ng-content />
        </div>
      </div>
    }
  `,
})
export class MotionModalComponent {
  readonly open = input(false);
  readonly presentation = input<'sheet' | 'dialog'>('dialog');
  readonly label = input('Dialog');
  readonly closed = output<void>();
}
