import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { Store } from '@ngrx/store';
import { AppState } from '../state';
import { loadUserFromStorage } from '../state/auth/auth.actions';

/**
 * As in the production bundle (main-QQUCZV4L.js): entry only when localStorage has both `auth_token` and
 * `user_data`; then the store is synced with loadUserFromStorage. The store's isAuthenticated flag is not consulted.
 */
export const authGuard: CanActivateFn = (route, state) => {
  const store = inject(Store<AppState>);
  const router = inject(Router);

  const token = localStorage.getItem('auth_token');
  const userData = localStorage.getItem('user_data');

  if (token && userData) {
    store.dispatch(loadUserFromStorage());
    return true;
  }
  return router.createUrlTree(['/auth/login']);
};
