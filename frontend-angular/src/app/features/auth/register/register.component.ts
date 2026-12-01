import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { DropdownModule } from 'primeng/dropdown';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    CommonModule, 
    FormsModule, 
    RouterLink,
    InputTextModule,
    PasswordModule,
    ButtonModule,
    MessageModule
  ],
  templateUrl: './register.component.html',
  styleUrl: './register.component.scss'
})
export class RegisterComponent {
  firstName = '';
  lastName = '';
  email = '';
  password = '';
  loading = signal(false);
  error = signal('');
  success = signal('');

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  onSubmit(): void {
    // Bundle (chunk-WNY5HJRB.js): whitespace-only names or email count as missing
    if (!this.firstName?.trim() || !this.lastName?.trim() || !this.email?.trim() || !this.password) {
      this.error.set('Please fill in all required fields');
      return;
    }

    this.loading.set(true);
    this.error.set('');
    this.success.set('');

    const userData = {
      firstName: this.firstName.trim(),
      lastName: this.lastName.trim(),
      email: this.email.trim().toLowerCase(),
      password: this.password
    };

    // KNOWN GAP (matches production bundle behavior, not a recovery bug): loading is reset only in
    // `complete`, which RxJS does not call after `error`. After a failed registration the button stays
    // disabled on "Creating account..." until the page is reloaded. Old reset it in `error`.
    // Preserved to match production; flagged for a deliberate fix decision later.
    this.authService.register(userData).subscribe({
      next: (response) => {
        this.success.set('Verification code sent to your email!');
        // Store email for OTP verification (Recovered keeps localStorage `pending_email`; the bundle's
        // sessionStorage `pending_registration` differs on purpose, see RECOVERY_NOTES open item 4)
        localStorage.setItem('pending_email', this.email);
        setTimeout(() => {
          // Bundle: the trimmed, lower-cased email
          this.router.navigate(['/auth/verify-otp'], {
            queryParams: { email: this.email.trim().toLowerCase() }
          });
        }, 1500);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Registration failed. Please try again.');
      },
      complete: () => this.loading.set(false)
    });
  }
}
