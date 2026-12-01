import { createReducer, on } from '@ngrx/store';
import { AuthState, initialState } from './auth.state';
import * as AuthActions from './auth.actions';
import { User } from '../../services/auth.service';

/**
 * Extract permissions from the active workspace
 * Checks localStorage for activeWorkspaceId, then finds the workspace and returns its permissions
 * Also initializes activeWorkspaceId if not set
 */
function extractPermissionsFromActiveWorkspace(user: User | null): string[] | null {
  if (!user?.workspaces) {
    return null;
  }
  
  // Get active workspace ID from localStorage
  let activeWorkspaceIdStr = localStorage.getItem('activeWorkspaceId');
  let workspace: any = null;
  
  if (activeWorkspaceIdStr) {
    const activeWorkspaceId = parseInt(activeWorkspaceIdStr, 10);
    if (!isNaN(activeWorkspaceId)) {
      workspace = user.workspaces.find(ws => ws.id === activeWorkspaceId);
      if (workspace?.role?.permissions) {
        return workspace.role.permissions;
      }
    }
  }
  
  // If no active workspace in localStorage, find and set the default/first workspace
  const defaultWorkspace = user.workspaces.find(ws => ws.defaultWorkspace);
  if (defaultWorkspace) {
    // Set this as the active workspace in localStorage
    localStorage.setItem('activeWorkspaceId', defaultWorkspace.id.toString());
    console.log('[Auth Reducer] Initialized activeWorkspaceId to default workspace:', defaultWorkspace.id);
    if (defaultWorkspace.role?.permissions) {
      return defaultWorkspace.role.permissions;
    }
  }
  
  // Fallback to first workspace
  if (user.workspaces.length > 0 && user.workspaces[0]) {
    const firstWorkspace = user.workspaces[0];
    // Set this as the active workspace in localStorage
    localStorage.setItem('activeWorkspaceId', firstWorkspace.id.toString());
    console.log('[Auth Reducer] Initialized activeWorkspaceId to first workspace:', firstWorkspace.id);
    if (firstWorkspace.role?.permissions) {
      return firstWorkspace.role.permissions;
    }
  }
  
  console.warn('[Auth Reducer] No workspaces found for user');
  return null;
}

export const authReducer = createReducer(
  initialState,
  
  // Login
  on(AuthActions.login, (state): AuthState => ({
    ...state,
    loading: true,
    error: null
  })),
  
  on(AuthActions.loginSuccess, (state, { user, token }): AuthState => {
    // Extract permissions from active workspace or fallback to roleDetails
    const permissions = extractPermissionsFromActiveWorkspace(user) || user?.roleDetails?.permissions || [];
    return {
      ...state,
      user,
      permissions,
      token,
      isAuthenticated: true,
      loading: false,
      error: null
    };
  }),
  
  on(AuthActions.loginFailure, (state, { error }): AuthState => ({
    ...state,
    loading: false,
    error,
    isAuthenticated: false
  })),
  
  // Logout
  on(AuthActions.logout, (state): AuthState => ({
    ...state,
    user: null,
    permissions: [],
    token: null,
    isAuthenticated: false,
    error: null
  })),
  
  // Load User From Storage
  on(AuthActions.loadUserFromStorageSuccess, (state, { user, token }): AuthState => {
    // Extract permissions from active workspace or fallback to roleDetails
    const permissions = extractPermissionsFromActiveWorkspace(user) || user?.roleDetails?.permissions || [];
    return {
      ...state,
      user,
      permissions,
      token,
      isAuthenticated: true,
      loading: false,
      error: null
    };
  }),
  
  // Profile updated: merge only the fields that are defined (production bundle, chunk-IJMM5L7U.js)
  on(AuthActions.profileUpdated, (state, { user }): AuthState => {
    if (!state.user) {
      return state;
    }
    const changes: Partial<User> = {};
    if (user.firstName !== undefined) {
      changes.firstName = user.firstName;
    }
    if (user.lastName !== undefined) {
      changes.lastName = user.lastName;
    }
    if (user.userName !== undefined) {
      changes.userName = user.userName ?? state.user.userName;
    }
    if (user.profilePicture !== undefined) {
      changes.profilePicture = user.profilePicture;
    }
    return {
      ...state,
      user: { ...state.user, ...changes }
    };
  }),

  // Update permissions when workspace changes
  on(AuthActions.updateActiveWorkspacePermissions, (state, { workspaceId }): AuthState => {
    if (!state.user) {
      return state;
    }
    
    // Find the workspace and extract its permissions
    const workspace = state.user.workspaces?.find(ws => ws.id === workspaceId);
    const permissions = workspace?.role?.permissions || [];
    
    return {
      ...state,
      permissions
    };
  }),
  
  // Clear Error
  on(AuthActions.clearAuthError, (state): AuthState => ({
    ...state,
    error: null
  }))
);
