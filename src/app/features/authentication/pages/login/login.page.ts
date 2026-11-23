import {
  type AnimationCallbackEvent,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { IonButton, IonContent, IonInput, IonNote } from '@ionic/angular';

import { environment } from '../../../../../environments/environment';
import { DEMO_ACCOUNT } from '../../../../core/constants/demo-account';
import { messageOf } from '../../../../core/models/api-error.model';
import { AuthService } from '../../../../core/services/auth.service';
import { safeReturnUrl } from '../../../../core/utils/return-url';
import { LottieDirective } from '../../../../motion/lottie.directive';
import { MotionEngine } from '../../../../motion/motion.engine';
import { OnboardingStepsComponent } from '../../../../motion/onboarding-steps.component';
import { ParallaxDirective } from '../../../../motion/parallax.directive';
import { PressDirective } from '../../../../motion/press.directive';
import { RippleDirective } from '../../../../motion/ripple.directive';

@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    IonContent,
    IonInput,
    IonButton,
    IonNote,
    ParallaxDirective,
    LottieDirective,
    OnboardingStepsComponent,
    PressDirective,
    RippleDirective,
  ],
  templateUrl: './login.page.html',
})
export class LoginPage {
  private readonly formBuilder = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly motion = inject(MotionEngine);

  readonly storySteps = ['Morning round', 'Clinical record', 'Quiet handover'];
  readonly showDemo = environment.useMockApi;
  readonly demoEmail = DEMO_ACCOUNT.email;
  readonly submitting = signal(false);
  readonly submitted = signal(false);
  readonly formError = signal<string | null>(null);
  readonly passwordVisible = signal(false);

  readonly form = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  emailError(): string {
    return this.fieldError('email', {
      required: 'Enter the work email.',
      email: 'Enter a valid email address.',
    });
  }

  passwordError(): string {
    return this.fieldError('password', {
      required: 'Enter the password.',
      minlength: 'Use at least 8 characters.',
    });
  }

  readonly enterPanel = (event: AnimationCallbackEvent): void => {
    void this.playEnter(event);
  };

  private async playEnter(event: AnimationCallbackEvent): Promise<void> {
    const done = (): void => event.animationComplete?.();
    if (this.motion.reduced()) {
      done();
      return;
    }
    try {
      const { default: gsap } = await import('gsap');
      const fields = event.target.querySelectorAll('[data-stagger]');
      gsap.fromTo(event.target, { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out' });
      gsap.fromTo(
        fields,
        { autoAlpha: 0, y: 12 },
        { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.08, delay: 0.15, onComplete: done },
      );
    } catch {
      done();
    }
  }

  togglePassword(): void {
    this.passwordVisible.update((visible) => !visible);
  }

  fillDemo(): void {
    this.form.setValue({
      email: DEMO_ACCOUNT.email,
      password: DEMO_ACCOUNT.password,
    });
    this.formError.set(null);
  }

  submit(): void {
    this.submitted.set(true);
    this.form.markAllAsTouched();
    if (this.form.invalid || this.submitting()) {
      return;
    }

    this.submitting.set(true);
    this.formError.set(null);
    const credentials = this.form.getRawValue();

    this.auth
      .login(credentials)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.submitting.set(false);
          const returnUrl = safeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl'));
          void this.router.navigateByUrl(returnUrl);
        },
        error: (error: unknown) => {
          this.submitting.set(false);
          this.formError.set(messageOf(error));
        },
      });
  }

  private fieldError(name: 'email' | 'password', messages: Record<string, string>): string {
    const control = this.form.controls[name];
    if (!this.submitted()) {
      return '';
    }
    for (const [error, message] of Object.entries(messages)) {
      if (control.hasError(error)) {
        return message;
      }
    }
    return '';
  }
}
