import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { of } from 'rxjs';
import { map, switchMap, catchError, tap } from 'rxjs/operators';
import { AuthService } from '../../services/auth.service';
import * as AuthActions from './auth.actions';

@Injectable()
export class AuthEffects {
  private actions$ = inject(Actions);
  private authService = inject(AuthService);
  private router = inject(Router);

  // Login Effect
  login$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.login),
      switchMap(({ tenantCode, email, password }) =>
        this.authService.loginWithObservable(tenantCode, email, password).pipe(
          map(response => {
            console.log('[AuthEffects] Login response received:', response);
            console.log('[AuthEffects] User workspaces count:', response.user.workspaces?.length || 0);
            console.log('[AuthEffects] User workspaces:', response.user.workspaces);
            
            // Save to localStorage
            localStorage.setItem('auth_token', response.access_token);
            localStorage.setItem('user_data', JSON.stringify(response.user));
            
            return AuthActions.loginSuccess({
              user: response.user,
              token: response.access_token
            });
          }),
          catchError(error => {
            const errorMessage = error.error?.message || error.message || 'Login failed';
            return of(AuthActions.loginFailure({ error: errorMessage }));
          })
        )
      )
    )
  );

  // Navigate on login success
  loginSuccess$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.loginSuccess),
      tap(() => {
        this.router.navigate(['/']);
      })
    ),
    { dispatch: false }
  );

  // Logout Effect
  logout$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.logout),
      tap(() => {
        // Clear localStorage
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user_data');
        // Navigate to login
        this.router.navigate(['/auth/login']);
      })
    ),
    { dispatch: false }
  );

  // Profile Updated Effect: merge the updated user into localStorage user_data (production bundle, chunk-IJMM5L7U.js)
  profileUpdated$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.profileUpdated),
      tap(({ user }) => {
        const userStr = localStorage.getItem('user_data');
        if (userStr) {
          const stored = JSON.parse(userStr);
          localStorage.setItem('user_data', JSON.stringify({ ...stored, ...user }));
        }
      })
    ),
    { dispatch: false }
  );

  // Load User From Storage Effect
  loadUserFromStorage$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.loadUserFromStorage),
      map(() => {
        const token = localStorage.getItem('auth_token');
        const userStr = localStorage.getItem('user_data');
        
        if (token && userStr) {
          const user = JSON.parse(userStr);
          return AuthActions.loadUserFromStorageSuccess({ user, token });
        }
        
        // Return a no-op action if no user in storage
        return AuthActions.clearAuthError();
      })
    )
  );
}
