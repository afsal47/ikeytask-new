import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { AppState } from '../state';
import { logout } from '../state/auth';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const store = inject(Store<AppState>);
  const token = authService.getToken();

  // Clone the request and add the authorization header if token exists
  if (token) {
    req = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  } else {
    // If no token and trying to access protected route, redirect to login
    if (!req.url.includes('/auth/')) {
      console.warn('No token found for protected route:', req.url);
    }
  }

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      // Handle 401 Unauthorized errors
      if (error.status === 401) {
        console.error('Unauthorized access - token may be invalid or expired');
        // Dispatch logout action to clear invalid token and redirect to login
        store.dispatch(logout());
      }
      return throwError(() => error);
    })
  );
};
