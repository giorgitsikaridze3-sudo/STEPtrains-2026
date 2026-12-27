import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  ReactiveFormsModule,
  FormBuilder,
  Validators,
  AbstractControl,
  ValidationErrors,
} from '@angular/forms';

import { AuthService } from '../../core/services/auth.service';

/** Handles login, registration, verification, resend, and password recovery. */
@Component({
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './auth.html',
  styleUrl: './auth.css',
})
export class AuthPage {
  private readonly formBuilder = inject(FormBuilder);
  readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly mode = signal('login');
  readonly error = signal('');
  readonly success = signal('');
  readonly loading = signal(false);
  readonly resendLoading = signal(false);

  readonly loginForm = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
    remember: [true],
  });

  readonly registerForm = this.formBuilder.nonNullable.group(
    {
      firstName: ['', [Validators.required, Validators.minLength(2)]],
      lastName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required],
    },
    {
      validators: this.passwordsMatchValidator,
    },
  );

  readonly verifyForm = this.formBuilder.nonNullable.group({
    email: [
      this.auth.pendingEmail(),
      [Validators.required, Validators.email],
    ],
    code: ['', [Validators.required, Validators.minLength(4)]],
  });

  readonly forgotForm = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  readonly resetForm = this.formBuilder.nonNullable.group({
    token: ['', Validators.required],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  constructor() {
    this.route.paramMap.subscribe((parameters) => {
      this.mode.set(parameters.get('mode') || 'login');

      if (this.mode() === 'verify-email') {
        this.verifyForm.patchValue({
          email: this.auth.pendingEmail(),
        });
      }
    });
  }

  private passwordsMatchValidator(control: AbstractControl): ValidationErrors | null {
    const password = control.get('password')?.value;
    const confirmPassword = control.get('confirmPassword')?.value;

    if (!password || !confirmPassword) {
      return null;
    }

    return password === confirmPassword
      ? null
      : { passwordMismatch: true };
  }

  /** Converts HTTP and ValidationProblemDetails errors into a readable message. */
  private showError(error: any): void {
    const body = error?.error;

    if (body?.errors) {
      const validationMessage = Object.values(body.errors)
        .flat()
        .join(' ');

      this.error.set(String(validationMessage || 'Invalid request'));
      return;
    }

    if (error?.status === 400) {
      this.error.set(body?.error || body?.message || 'Invalid registration or verification data');
      return;
    }

    if (error?.status === 401) {
      this.error.set('The email or password is incorrect');
      return;
    }

    if (error?.status === 500) {
      this.error.set('The server encountered an error. Please try again.');
      return;
    }

    this.error.set(
      body?.error
      || body?.message
      || error?.message
      || 'A network error occurred. Please try again.',
    );
  }

  submitLogin(): void {
    if (this.loading()) {
      return;
    }

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set('');

    this.auth.login(this.loginForm.getRawValue()).subscribe({
      next: (response) => {
        this.loading.set(false);

        if (response.isVerified === false) {
          this.auth.setPendingEmail(this.loginForm.getRawValue().email);
          this.router.navigate(['/auth/verify-email']);
        } else {
          const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
          this.router.navigateByUrl(returnUrl || '/profile');
        }
      },
      error: (error) => {
        this.loading.set(false);
        this.showError(error);
      },
    });
  }

  submitRegister(): void {
    if (this.loading()) {
      return;
    }

    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set('');
    this.success.set('');

    const formValue = this.registerForm.getRawValue();

    this.auth.register({
      firstName: formValue.firstName,
      lastName: formValue.lastName,
      email: formValue.email,
      password: formValue.password,
      confirmPassword: formValue.confirmPassword,
    }) . subscribe({
      next: (response: any) => {
        this.loading.set(false);

        if (response?.isSuccess === false) {
          this.error.set(response.error || 'Registration failed');
          return;
        }

        this.auth.setPendingEmail(formValue.email);
        this.success.set('Registration successful');

        // Registration requires verification in the trains API even if a token is returned.
        this.router.navigate(['/auth/verify-email']);
      },
      error: (error) => {
        this.loading.set(false);
        this.showError(error);
      },
    });
  }

  submitVerify(): void {
    if (this.loading()) {
      return;
    }

    if (this.verifyForm.invalid) {
      this.verifyForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set('');
    this.success.set('');

    const email = this.verifyForm.value.email || '';
    const code = this.verifyForm.value.code || '';

    this.auth.verifyEmail(email, code).subscribe({
      next: (response: any) => {
        this.loading.set(false);

        if (response?.isSuccess === false) {
          this.error.set(response.error || 'Invalid or expired verification code');
          return;
        }

        this.success.set('Email verified successfully');
        this.router.navigate(['/profile']);
      },
      error: (error) => {
        this.loading.set(false);
        this.showError(error);
      },
    });
  }

  resend(): void {
    if (this.resendLoading()) {
      return;
    }

    const email =
      this.verifyForm.value.email || this.auth.pendingEmail();

    if (!email) {
      this.error.set('Enter your email address first');
      return;
    }

    this.resendLoading.set(true);
    this.error.set('');
    this.success.set('');

    this.auth.resendVerification(email).subscribe({
      next: (response: any) => {
        this.resendLoading.set(false);

        if (response?.isSuccess === false) {
          this.error.set(response.error || 'Could not resend the verification code');
        } else {
          this.success.set('Verification code sent');
        }
      },
      error: (error) => {
        this.resendLoading.set(false);
        this.showError(error);
      },
    });
  }

  submitForgot(): void {
    if (this.forgotForm.invalid) {
      this.forgotForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);

    const email = this.forgotForm.value.email || '';

    this.auth.forgotPassword(email).subscribe({
      next: () => {
        this.loading.set(false);
        this.success.set('Password reset instructions sent to your email');
      },
      error: (error) => {
        this.loading.set(false);
        this.showError(error);
      },
    });
  }

  submitReset(): void {
    if (this.resetForm.invalid) {
      this.resetForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);

    const token = this.resetForm.value.token || '';
    const password = this.resetForm.value.password || '';

    this.auth.resetPassword(token, password).subscribe({
      next: () => {
        this.loading.set(false);
        this.success.set('Password changed successfully');
        this.router.navigate(['/auth/login']);
      },
      error: (error) => {
        this.loading.set(false);
        this.showError(error);
      },
    });
  }
}
