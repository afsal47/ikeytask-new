import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { PasswordModule } from 'primeng/password';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { AuthService } from '../../../core/services/auth.service';

// Reconstructed from the production bundle (chunk-FR6ER3A7.js, ResetPasswordComponent).
// Texts, fields, validation, API calls and navigation match the bundle.
@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    PasswordModule,
    ButtonModule,
    MessageModule
  ],
  templateUrl: './reset-password.component.html',
  styleUrl: './reset-password.component.scss'
})
export class ResetPasswordComponent implements OnInit {
  newPassword = '';
  confirmPassword = '';
  loading = signal(false);
  error = signal('');
  success = signal('');
  resetToken: string | null = null;

  private authService = inject(AuthService);
  private router = inject(Router);

  ngOnInit(): void {
    this.resetToken = AuthService.getResetToken();
    if (!this.resetToken) {
      this.router.navigate(['/auth/forgot-password']);
    }
  }

  onSubmit(): void {
    this.error.set('');
    if (!this.resetToken) {
      this.router.navigate(['/auth/forgot-password']);
      return;
    }
    if (!this.newPassword || this.newPassword.length < 6) {
      this.error.set('New password must be at least 6 characters');
      return;
    }
    if (this.newPassword !== this.confirmPassword) {
      this.error.set('Passwords do not match');
      return;
    }

    this.loading.set(true);

    // KNOWN GAP (matches production bundle behavior, not a recovery bug): loading is reset only in
    // `complete`, which RxJS does not call after `error`. After a non-401 failure the button stays
    // disabled on "Saving..." until the page is reloaded.
    // Preserved to match production; flagged for a deliberate fix decision later.
    this.authService.resetPassword(this.resetToken, this.newPassword).subscribe({
      next: (res) => {
        AuthService.removeResetToken();
        this.success.set(res.message);
        setTimeout(() => this.router.navigate(['/auth/login']), 2000);
      },
      error: (e) => {
        if (e.status === 401) {
          AuthService.removeResetToken();
          this.resetToken = null;
          this.router.navigate(['/auth/forgot-password']);
        }
        this.error.set(e.error?.message || e.message || 'Failed to reset password. Please try again.');
      },
      complete: () => this.loading.set(false)
    });
  }
}
