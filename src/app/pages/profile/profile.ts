import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';

import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { User } from '../../models/api.models';

/** Loads and updates the authenticated user's profile and password. */
@Component({
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
})
export class ProfilePage {
  private readonly api = inject(ApiService);
  readonly auth = inject(AuthService);
  private readonly formBuilder = inject(FormBuilder);

  readonly user = signal<User | null>(null);
  readonly message = signal('');
  readonly error = signal('');

  readonly editForm = this.formBuilder.nonNullable.group({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    address: '',
    pictureUrl: '',
    dateOfBirth: '',
  });

  readonly passwordForm = this.formBuilder.nonNullable.group({
    currentPassword: '',
    newPassword: '',
  });

  constructor() {
    this.load();
  }

  load(): void {
    this.api.getMe().subscribe({
      next: (user) => {
        this.user.set(user);
        this.editForm.patchValue({
          firstName: user.firstName || '',
          lastName: user.lastName || '',
          email: user.email || '',
          phoneNumber: user.details?.phoneNumber || '',
          address: user.details?.address || '',
          pictureUrl: user.details?.pictureUrl || '',
          dateOfBirth: user.details?.dob
            ? user.details.dob.slice(0, 10)
            : '',
        });
      },
      error: (error) => {
        this.error.set(error.error?.error || 'Could not load profile');
      },
    });
  }

  save(): void {
    const formValue = this.editForm.getRawValue();
    const dateOfBirth = formValue.dateOfBirth
      ? `${formValue.dateOfBirth}T00:00:00`
      : undefined;

    this.api.editProfile({
      ...formValue,
      dateOfBirth,
    }).subscribe({
      next: (response) => {
        const result = response as any;

        if (result?.isSuccess === false) {
          this.error.set(result.error || 'Could not update profile');
        } else {
          this.message.set('Profile updated');
          this.load();
        }
      },
      error: (error) => {
        this.error.set(error.error?.error || 'Could not update profile');
      },
    });
  }

  changePassword(): void {
    const currentPassword = this.passwordForm.value.currentPassword || '';
    const newPassword = this.passwordForm.value.newPassword || '';

    this.api.changePassword(currentPassword, newPassword).subscribe({
      next: (response) => {
        const result = response as any;

        if (result?.isSuccess === false) {
          this.error.set(result.error || 'Could not change password');
        } else {
          this.message.set('Password changed');
        }
      },
      error: (error) => {
        this.error.set(error.error?.error || 'Could not change password');
      },
    });
  }

  deleteProfile(): void {
    if (!confirm('Delete your account?')) {
      return;
    }

    this.api.deleteProfile().subscribe({
      next: () => this.auth.logout(),
      error: (error) => {
        this.error.set(error.error?.error || 'Could not delete account');
      },
    });
  }
}