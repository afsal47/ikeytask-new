import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { AuthService } from '../../../core/services/auth.service';

// Reconstructed from the production bundle (chunk-X5SBBQBC.js, ForgotPasswordComponent).
// Texts, fields, validation, API calls and navigation match the bundle.
@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    InputTextModule,
    ButtonModule,
    MessageModule
  ],
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.scss'
})
export class ForgotPasswordComponent {
  email = '';
  otpCode = '';
  step = signal(1);
  loading = signal(false);
  error = signal('');
  success = signal('');

  private authService = inject(AuthService);
  private router = inject(Router);

  onSubmit(): void {
    if (!this.email?.trim()) {
      this.error.set('Please enter your email');
      return;
    }

    this.loading.set(true);
    this.error.set('');
    this.success.set('');

    // KNOWN GAP (matches production bundle behavior, not a recovery bug): loading is reset only in
    // `complete`, which RxJS does not call after `error`. After a failed request the button stays
    // disabled on "Sending..." until the page is reloaded.
    // Preserved to match production; flagged for a deliberate fix decision later.
    this.authService.forgotPassword(this.email.trim().toLowerCase()).subscribe({
      next: (res) => {
        this.success.set(res.message);
        this.step.set(2);
      },
      error: (e) => {
        this.error.set(e.error?.message || e.message || 'Something went wrong. Please try again.');
      },
      complete: () => this.loading.set(false)
    });
  }

  onVerifyOtp(): void {
    this.error.set('');
    if (!this.otpCode?.trim()) {
      this.error.set('Please enter the code from your email');
      return;
    }

    this.loading.set(true);

    // KNOWN GAP (matches production bundle behavior, not a recovery bug): as in onSubmit, loading is
    // reset only in `complete`, so after a wrong or expired code the button stays disabled on "Verifying...".
    // Preserved to match production; flagged for a deliberate fix decision later.
    this.authService.verifyResetOtp(this.email.trim().toLowerCase(), this.otpCode.trim()).subscribe({
      next: (res) => {
        AuthService.saveResetToken(res.resetToken);
        AuthService.scheduleResetTokenRemoval();
        this.router.navigate(['/auth/reset-password']);
      },
      error: (e) => {
        this.error.set(e.error?.message || e.message || 'Invalid or expired code. Please try again.');
      },
      complete: () => this.loading.set(false)
    });
  }
}
