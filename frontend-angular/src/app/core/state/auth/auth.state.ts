import { User } from '../../services/auth.service';

export interface AuthState {
  user: User | null;
  permissions: string[]; // Extracted permissions array for easy access
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
}

// Load initial state from localStorage if available
function getInitialState(): AuthState {
  const token = localStorage.getItem('auth_token');
  const userStr = localStorage.getItem('user_data');
  
  if (token && userStr) {
    try {
      const user = JSON.parse(userStr);
      // Extract permissions from user.roleDetails.permissions
      const permissions = user?.roleDetails?.permissions || [];
      return {
        user,
        permissions,
        token,
        isAuthenticated: true,
        loading: false,
        error: null
      };
    } catch (e) {
      console.error('Error parsing user data from localStorage:', e);
    }
  }
  
  return {
    user: null,
    permissions: [],
    token: null,
    isAuthenticated: false,
    loading: false,
    error: null
  };
}

export const initialState: AuthState = getInitialState();
