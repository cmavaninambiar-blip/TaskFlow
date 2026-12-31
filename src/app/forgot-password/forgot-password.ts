
import { Component, inject, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { Router,RouterLink } from '@angular/router';
import { AuthService } from '../auth';

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink],
  styleUrl: './forgot-password.css',
  templateUrl: './forgot-password.html'
})
export class ForgotPassword {
  private router = inject(Router);
  private authService = inject(AuthService);

  isLoading = signal(false);
  successMessage = signal('');
  errorMessage = signal('');

  forgotPasswordForm = new FormGroup({
    email: new FormControl('', [
      Validators.required,
      Validators.email
    ])
  });

  submit(): void {

    if (this.forgotPasswordForm.invalid) {
      this.forgotPasswordForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.successMessage.set('');
    this.errorMessage.set('');

    const email = this.forgotPasswordForm.value.email!;

    this.authService.forgotPassword(email).subscribe({

      next: (response) => {
        this.isLoading.set(false);
        this.successMessage.set(
          response || 'If the email is registered, a password reset link will be sent.'
        );
        setTimeout(() => {
    this.router.navigate(['/login']);
  }, 2000);
      },

      error: () => {
        this.isLoading.set(false);
        this.errorMessage.set(
          'Unable to process your request. Please try again.'
        );
      }

    });
  }
}
