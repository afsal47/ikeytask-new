import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { AuthService } from '../../../core/services/auth.service';
import { loadUserFromStorageSuccess } from '../../../core/state/auth/auth.actions';
import { AppState } from '../../../core/state';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { CardModule } from 'primeng/card';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';

interface GoogleUser {
  googleId: string;
  email: string;
  userName: string;
  profilePicture?: string;
}

@Component({
  selector: 'app-google-select-workspace',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    InputTextModule,
    ButtonModule,
    MessageModule,
    CardModule,
    IconFieldModule,
    InputIconModule
  ],
  templateUrl: './google-select-workspace.component.html',
  styleUrl: './google-select-workspace.component.scss'
})
export class GoogleSelectWorkspaceComponent implements OnInit {
  googleUser = signal<GoogleUser | null>(null);
  tenantCode = '';
  workspaceCode = '';
  loading = signal(false);
  error = signal('');
  mode: 'join' | 'create' = 'join';

  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private authService = inject(AuthService);
  private store = inject(Store<AppState>);

  ngOnInit(): void {
    // Get Google user data from query params
    this.route.queryParams.subscribe(params => {
      const data = params['data'];
      if (data) {
        try {
          const userData = JSON.parse(decodeURIComponent(data));
          this.googleUser.set(userData);
        } catch (e) {
          this.error.set('Invalid user data. Please try logging in again.');
        }
      } else {
        this.error.set('Missing user data. Please try logging in again.');
      }
    });
  }

  onTenantCodeChange(event: any): void {
    this.tenantCode = event.target.value.toUpperCase();
  }

  onWorkspaceCodeChange(event: any): void {
    this.workspaceCode = event.target.value.toUpperCase();
  }

  setMode(mode: 'join' | 'create'): void {
    this.mode = mode;
    this.error.set('');
  }

  onSubmit(): void {
    // Only require tenantCode when joining existing workspace
    if (this.mode === 'join' && !this.tenantCode) {
      this.error.set('Please enter organization code');
      return;
    }

    if (this.mode === 'join' && !this.workspaceCode) {
      this.error.set('Please enter workspace code');
      return;
    }

    const googleUser = this.googleUser();
    if (!googleUser) {
      this.error.set('User data not found. Please try logging in again.');
      return;
    }

    this.loading.set(true);
    this.error.set('');

    // If creating new workspace, don't send tenantCode (will auto-create)
    const tenantCode = this.mode === 'create' ? undefined : this.tenantCode;
    
    this.authService.completeGoogleRegistration(
      googleUser,
      tenantCode,
      this.mode === 'join' ? this.workspaceCode : undefined
    ).subscribe({
      next: (response) => {
        // Store token and user data
        localStorage.setItem('auth_token', response.access_token);
        localStorage.setItem('user_data', JSON.stringify(response.user));
        
        // Dispatch action to update store
        this.store.dispatch(loadUserFromStorageSuccess({ 
          user: response.user, 
          token: response.access_token 
        }));
        
        // Navigate to dashboard
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err.error?.message || 'Registration failed. Please try again.');
      }
    });
  }
}

