import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { Store } from '@ngrx/store';
import { AuthService } from '../../../core/services/auth.service';
import { loginSuccess, loginFailure } from '../../../core/state/auth';

@Component({
  selector: 'app-verify-otp',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    InputTextModule,
    ButtonModule,
    MessageModule
  ],
  templateUrl: './verify-otp.component.html',
  styleUrl: './verify-otp.component.scss'
})
export class VerifyOTPComponent implements OnInit {
  email = '';
  otpCode = '';
  loading = signal(false);
  resending = signal(false);
  error = signal('');
  success = signal('');

  private store = inject(Store);

  constructor(
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    // Get email from query params or localStorage
    this.route.queryParams.subscribe(params => {
      this.email = params['email'] || localStorage.getItem('pending_email') || '';
    });
  }

  onSubmit(): void {
    if (!this.email || !this.otpCode) {
      this.error.set('Please enter your email and verification code');
      return;
    }

    if (this.otpCode.length !== 4) {
      this.error.set('Verification code must be 4 digits');
      return;
    }

    this.loading.set(true);
    this.error.set('');
    this.success.set('');

    this.authService.verifyOTP(this.email.trim().toLowerCase(), this.otpCode.trim()).subscribe({
      next: (response) => {
        // Clear pending email from storage
        localStorage.removeItem('pending_email');

        // Matches the production bundle (chunk-DXX5SOOD.js): store the login response exactly as the
        // login effect does (auth_token + user_data in localStorage), then dispatch the existing loginSuccess action.
        localStorage.setItem('auth_token', response.access_token);
        localStorage.setItem('user_data', JSON.stringify(response.user));
        this.store.dispatch(loginSuccess({ user: response.user, token: response.access_token }));

        // KNOWN GAP (matches production bundle behavior, not a recovery bug): the loginSuccess$ effect
        // navigates to '/' at once, and this timer then navigates to /auth/setup-profile 1 second later,
        // so the user briefly lands on the app before the setup page.
        // Preserved to match production; flagged for a deliberate fix decision later.
        this.success.set('Account created! Setting up your profile...');
        setTimeout(() => this.router.navigate(['/auth/setup-profile']), 1000);
      },
      error: (err) => {
        // Matches the bundle: message fallback chain and loginFailure dispatch.
        this.error.set(err.error?.message || err.message || 'Invalid verification code. Please try again.');
        this.store.dispatch(loginFailure({ error: this.error() }));
        this.loading.set(false);
      }
    });
  }

  resendCode(): void {
    if (!this.email) {
      this.error.set('Email is required');
      return;
    }

    this.resending.set(true);
    this.error.set('');
    this.success.set('');

    this.authService.resendOTP(this.email).subscribe({
      next: (response) => {
        this.success.set('Verification code resent to your email!');
        this.resending.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to resend code. Please try again.');
        this.resending.set(false);
      }
    });
  }
}

