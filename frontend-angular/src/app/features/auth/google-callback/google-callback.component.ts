import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { Store } from '@ngrx/store';
import { AuthService, User } from '../../../core/services/auth.service';
import { loadUserFromStorageSuccess } from '../../../core/state/auth/auth.actions';
import { AppState } from '../../../core/state';

@Component({
  selector: 'app-google-callback',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="callback-container">
      <div class="callback-card">
        <div class="spinner"></div>
        <p>Completing sign in...</p>
      </div>
    </div>
  `,
  styles: [`
    .callback-container {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    }

    .callback-card {
      background: white;
      border-radius: 12px;
      padding: 2rem;
      text-align: center;
      box-shadow: var(--shadow-lg);

      p {
        margin-top: 1rem;
        color: #6b7280;
      }
    }

    .spinner {
      width: 40px;
      height: 40px;
      border: 4px solid #f3f4f6;
      border-top-color: var(--primary-color);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
      margin: 0 auto;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `]
})
export class GoogleCallbackComponent implements OnInit {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private store = inject(Store<AppState>);

  ngOnInit(): void {
    console.log('[GoogleCallback] Component initialized');
    console.log('[GoogleCallback] Current URL:', window.location.href);
    console.log('[GoogleCallback] Query params:', this.route.snapshot.queryParams);
    
    this.route.queryParams.subscribe(params => {
      console.log('[GoogleCallback] Query params received:', params);
      
      const token = params['token'];
      const userData = params['user'];
      const error = params['error'];

      console.log('[GoogleCallback] Token:', token ? 'Present' : 'Missing');
      console.log('[GoogleCallback] UserData:', userData ? 'Present' : 'Missing');
      console.log('[GoogleCallback] Error:', error || 'None');

      if (error) {
        console.error('[GoogleCallback] Error received:', error);
        this.router.navigate(['/auth/login'], {
          queryParams: { error: decodeURIComponent(error) }
        });
      } else if (token && userData) {
        try {
          console.log('[GoogleCallback] Storing token and user data...');
          
          // Store token and user data
          localStorage.setItem('auth_token', token);
          const decodedUser = decodeURIComponent(userData);
          console.log('[GoogleCallback] Decoded user data:', decodedUser);
          const user: User = JSON.parse(decodedUser);
          localStorage.setItem('user_data', JSON.stringify(user));
          
          console.log('[GoogleCallback] ✅ Token stored in localStorage');
          console.log('[GoogleCallback] ✅ User stored in localStorage');
          console.log('[GoogleCallback] User ID:', user.id);
          console.log('[GoogleCallback] User Email:', user.email);
          
          // Verify storage
          const storedToken = localStorage.getItem('auth_token');
          const storedUser = localStorage.getItem('user_data');
          console.log('[GoogleCallback] Verification - Token in storage:', !!storedToken);
          console.log('[GoogleCallback] Verification - User in storage:', !!storedUser);
          
          // Dispatch action to update store
          this.store.dispatch(loadUserFromStorageSuccess({ user, token }));
          
          // Wait a moment for store to update, then navigate
          setTimeout(() => {
            console.log('[GoogleCallback] Navigating to dashboard');
            window.location.href = '/dashboard';
          }, 500);
        } catch (e) {
          console.error('[GoogleCallback] ❌ Error parsing user data:', e);
          console.error('[GoogleCallback] Error details:', e);
          this.router.navigate(['/auth/login'], {
            queryParams: { error: 'Failed to parse user data' }
          });
        }
      } else {
        // No token or error, redirect to login
        console.error('[GoogleCallback] ❌ No token or userData received');
        console.error('[GoogleCallback] Token:', token);
        console.error('[GoogleCallback] UserData:', userData);
        this.router.navigate(['/auth/login'], {
          queryParams: { error: 'Authentication failed - no token or user data received' }
        });
      }
    });
  }
}

