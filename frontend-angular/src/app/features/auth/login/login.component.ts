import { Component, signal, inject, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { Store } from '@ngrx/store';
import { Subject, takeUntil } from 'rxjs';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { CheckboxModule } from 'primeng/checkbox';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { AuthService } from '../../../core/services/auth.service';
import { selectAuthLoading, selectAuthError, selectIsAuthenticated } from '../../../core/state/auth';
import { loadUserFromStorage } from '../../../core/state/auth/auth.actions';
import { AppState } from '../../../core/state';
import { environment } from '@environments/environment';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule, 
    FormsModule, 
    RouterLink,
    InputTextModule,
    PasswordModule,
    CheckboxModule,
    ButtonModule,
    MessageModule,
    IconFieldModule,
    InputIconModule
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent implements OnInit, OnDestroy {
  email = '';
  password = '';
  rememberMe = false;
  loading = signal(false);
  error = signal('');
  success = signal('');
  googleAuthUrl = `${environment.apiUrl}/auth/google`;

  private readonly REMEMBER_EMAIL_KEY = 'remembered_email';
  private readonly REMEMBER_FLAG_KEY = 'remember_me';
  private destroy$ = new Subject<void>();
  private store = inject(Store<AppState>);

  constructor(
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.loadRememberedCredentials();
    
    // Check if already authenticated and redirect
    const token = localStorage.getItem('auth_token');
    const userData = localStorage.getItem('user_data');
    if (token && userData) {
      // Dispatch loadUserFromStorage to sync store
      this.store.dispatch(loadUserFromStorage());
    }
    
    // Subscribe to auth state
    this.store.select(selectAuthLoading)
      .pipe(takeUntil(this.destroy$))
      .subscribe(loading => this.loading.set(loading));
    
    this.store.select(selectAuthError)
      .pipe(takeUntil(this.destroy$))
      .subscribe(error => {
        if (error) {
          this.error.set(error);
          this.loading.set(false);
        }
      });
    
    // Navigate on successful login OR if already authenticated
    this.store.select(selectIsAuthenticated)
      .pipe(takeUntil(this.destroy$))
      .subscribe(isAuth => {
        if (isAuth) {
          this.saveRememberedCredentials();
          // Redirect to dashboard if already authenticated
          this.router.navigate(['/dashboard']);
        }
      });
  }

  ngOnInit(): void {
    // Check for query params from OTP verification
    this.route.queryParams.subscribe(params => {
      if (params['verified'] === 'true') {
        this.success.set('Email verified successfully! Please log in to continue.');
        // Pre-fill email if provided
        if (params['email']) {
          this.email = params['email'];
        }
        // Clear query params after reading
        this.router.navigate([], {
          relativeTo: this.route,
          queryParams: {},
          replaceUrl: true
        });
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadRememberedCredentials(): void {
    const rememberFlag = localStorage.getItem(this.REMEMBER_FLAG_KEY);
    if (rememberFlag === 'true') {
      this.rememberMe = true;
      this.email = localStorage.getItem(this.REMEMBER_EMAIL_KEY) || '';
    }
  }

  saveRememberedCredentials(): void {
    if (this.rememberMe) {
      localStorage.setItem(this.REMEMBER_FLAG_KEY, 'true');
      localStorage.setItem(this.REMEMBER_EMAIL_KEY, this.email);
    } else {
      localStorage.removeItem(this.REMEMBER_FLAG_KEY);
      localStorage.removeItem(this.REMEMBER_EMAIL_KEY);
    }
  }

  onSubmit(): void {
    if (!this.email || !this.password) {
      this.error.set('Please fill in all fields');
      return;
    }

    this.error.set('');
    // Dispatch login action - effect will handle API call and navigation
    // Pass undefined for tenantCode since it's optional now
    this.authService.login(undefined, this.email, this.password);
  }

}
