
import { Component, inject, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { ActivatedRoute,Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth';

@Component({
  selector: 'app-reset-password',
  imports: [ReactiveFormsModule, RouterLink],
  styleUrl: './reset-password.css',
  templateUrl: './reset-password.html'
})
export class ResetPassword {

  private authService = inject(AuthService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  token = this.route.snapshot.queryParamMap.get('token') ?? '';

  showPassword = false;
  showConfirmPassword = false;

  isLoading = signal(false);
  successMessage = signal('');
  errorMessage = signal('');

  resetPasswordForm = new FormGroup({
    newPassword: new FormControl('', [
      Validators.required,
      Validators.minLength(8)
    ]),
    confirmPassword: new FormControl('', [
      Validators.required
    ])
  });

  submit(): void {

    if (!this.token) {
      this.errorMessage.set(
        'This password reset link is invalid. Please request a new one.'
      );
      return;
    }

    if (this.resetPasswordForm.invalid) {
      this.resetPasswordForm.markAllAsTouched();
      return;
    }

    const newPassword = this.resetPasswordForm.value.newPassword!;
    const confirmPassword = this.resetPasswordForm.value.confirmPassword!;

    if (newPassword !== confirmPassword) {
      this.errorMessage.set('Passwords do not match.');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.authService.resetPassword(
      this.token,
      newPassword,
      confirmPassword
    ).subscribe({

      next: (response) => {
        this.isLoading.set(false);
         this.successMessage.set(
    'Password reset successful! Redirecting to login...'
  );

        this.resetPasswordForm.reset();
         setTimeout(() => {
    this.router.navigate(['/login']);
  }, 1500);
      },

      error: (error) => {
        this.isLoading.set(false);

        this.errorMessage.set(
          error.error?.message ||
          'This reset link is invalid or expired. Please request a new one.'
        );
      }

    });
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPassword(): void {
    this.showConfirmPassword = !this.showConfirmPassword;
  }
}
