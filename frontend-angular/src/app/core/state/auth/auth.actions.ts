import { createAction, props } from '@ngrx/store';
import { User } from '../../services/auth.service';

// Login Actions
export const login = createAction(
  '[Auth] Login',
  props<{ tenantCode?: string; email: string; password: string }>()
);

export const loginSuccess = createAction(
  '[Auth] Login Success',
  props<{ user: User; token: string }>()
);

export const loginFailure = createAction(
  '[Auth] Login Failure',
  props<{ error: string }>()
);

// Logout Action
export const logout = createAction('[Auth] Logout');

// Load User From Storage (on app init)
export const loadUserFromStorage = createAction('[Auth] Load User From Storage');

export const loadUserFromStorageSuccess = createAction(
  '[Auth] Load User From Storage Success',
  props<{ user: User; token: string }>()
);

// Clear Error
export const clearAuthError = createAction('[Auth] Clear Error');

// Update Permissions for Active Workspace
export const updateActiveWorkspacePermissions = createAction(
  '[Auth] Update Active Workspace Permissions',
  props<{ workspaceId: number }>()
);

// Profile Updated (production bundle, chunk-IORF2EEY.js: "[Auth] Profile Updated"), dispatched by the profile page
export const profileUpdated = createAction(
  '[Auth] Profile Updated',
  props<{ user: Partial<User> }>()
);
