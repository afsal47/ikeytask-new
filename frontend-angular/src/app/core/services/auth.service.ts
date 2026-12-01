import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { environment } from '@environments/environment';
import { login, logout, loadUserFromStorage } from '../state/auth';
import { selectCurrentUser, selectIsAuthenticated, selectAuthToken } from '../state/auth';
import { AppState } from '../state';

export interface Workspace {
  id: number;
  tenantId?: number;
  ownerId?: number;
  workspaceCode: string;
  workspaceName: string;
  description?: string;
  status: string;
  subscriptionTier?: string;
  maxProjects?: number;
  maxStorageMB?: number;
  currentStorageMB?: number;
  createdDate?: string;
  updatedDate?: string;
  defaultWorkspace?: boolean;
  // Sent by Server's login response (generateLoginResponse); read by the layout as in the bundle.
  isOwner?: boolean;
  role?: {
    id: number;
    name: string;
    permissions: string[];
  };
  roleId?: number;
}

export interface UserWorkspace {
  id: number;
  workspaceId: number;
  workspace: Workspace;
  roleId?: number;
  role?: {
    id: number;
    name: string;
  };
  defaultWorkspace: boolean;
  status: string;
}

export interface User {
  id: number;
  email: string;
  userName: string;
  role: string;
  roleId?: number;
  isOwner?: boolean;
  roleDetails?: {
    id: number;
    name: string;
    permissions: string[];
  };
  tenantId: number;
  workspaceId?: number;
  tenantName: string;
  workspaces?: Workspace[];
  userWorkspaces?: UserWorkspace[];
  // Profile fields merged in by the profileUpdated reducer (production bundle)
  firstName?: string;
  lastName?: string;
  profilePicture?: string | null;
}

export interface LoginResponse {
  access_token: string;
  user: User;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly TOKEN_KEY = 'auth_token';
  private readonly USER_KEY = 'user_data';
  
  private store = inject(Store<AppState>);

  constructor(private http: HttpClient) {
    // Load user from storage on service initialization
    this.loadUserFromStorage();
  }

  // Dispatch login action - effect will handle API call
  login(tenantCode: string | undefined, email: string, password: string): void {
    this.store.dispatch(login({ tenantCode, email, password }));
  }

  // Direct login method for components that need the Observable (backward compatibility)
  // Payload matches the production bundle and Server's LoginDto: { tenantCode?, usernameOrEmail, password }.
  loginWithObservable(tenantCode: string | undefined, usernameOrEmail: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, {
      tenantCode: tenantCode || undefined,
      usernameOrEmail: usernameOrEmail.trim(),
      password
    });
  }

  register(userData: any): Observable<any> {
    return this.http.post(`${environment.apiUrl}/auth/register`, userData);
  }

  verifyOTP(email: string, otpCode: string): Observable<any> {
    return this.http.post(`${environment.apiUrl}/auth/verify-otp`, { email, otpCode });
  }

  resendOTP(email: string): Observable<any> {
    return this.http.post(`${environment.apiUrl}/auth/resend-otp`, { email });
  }

  // Password reset: endpoints and bodies match the production bundle (chunk-IJMM5L7U) and Server's DTOs.
  forgotPassword(email: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${environment.apiUrl}/auth/forgot-password`, {
      email: email.toLowerCase().trim()
    });
  }

  verifyResetOtp(email: string, otpCode: string): Observable<{ resetToken: string }> {
    return this.http.post<{ resetToken: string }>(`${environment.apiUrl}/auth/verify-reset-otp`, {
      email: email.toLowerCase().trim(),
      otpCode: otpCode.trim()
    });
  }

  resetPassword(resetToken: string, newPassword: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${environment.apiUrl}/auth/reset-password`, {
      resetToken,
      newPassword
    });
  }

  // Reset-token storage. Key and TTL match the production bundle's static AuthService fields.
  static readonly RESET_TOKEN_KEY = 'password_reset_token';
  static readonly RESET_TOKEN_TTL_MS = 1 * 60 * 1000;

  // save/get/remove are small wrappers added in recovery; the bundle's components call
  // sessionStorage directly with RESET_TOKEN_KEY. Behavior is the same.
  static saveResetToken(token: string): void {
    sessionStorage.setItem(AuthService.RESET_TOKEN_KEY, token);
  }

  static getResetToken(): string | null {
    return sessionStorage.getItem(AuthService.RESET_TOKEN_KEY);
  }

  static removeResetToken(): void {
    sessionStorage.removeItem(AuthService.RESET_TOKEN_KEY);
  }

  // KNOWN GAP (matches production bundle behavior, not a recovery bug): the browser drops the reset token after 60 seconds although Server's token lasts 15 minutes. Preserved to match production; flagged for a deliberate decision later.
  static scheduleResetTokenRemoval(): void {
    setTimeout(() => {
      sessionStorage.removeItem(AuthService.RESET_TOKEN_KEY);
    }, AuthService.RESET_TOKEN_TTL_MS);
  }

  /** GET auth/profile -> { user } (production bundle, chunk-IJMM5L7U.js). */
  getProfile(): Observable<any> {
    return this.http.get(`${environment.apiUrl}/auth/profile`);
  }

  updateProfile(profileData: any): Observable<any> {
    return this.http.put(`${environment.apiUrl}/auth/profile`, profileData);
  }

  updatePreferences(preferencesData: any): Observable<any> {
    return this.http.put(`${environment.apiUrl}/auth/preferences`, preferencesData);
  }

  getPreferences(): Observable<any> {
    return this.http.get(`${environment.apiUrl}/auth/preferences`);
  }

  registerTenant(tenantData: any): Observable<any> {
    return this.http.post(`${environment.apiUrl}/auth/register-tenant`, tenantData);
  }

  // Google OAuth login - redirects to backend
  loginWithGoogle(): void {
    const googleAuthUrl = `${environment.apiUrl}/auth/google`;
    console.log('[AuthService] Redirecting to Google OAuth:', googleAuthUrl);
    console.log('[AuthService] Environment API URL:', environment.apiUrl);
    
    // Use window.location.assign instead of href to ensure it works
    window.location.assign(googleAuthUrl);
  }

  // Complete Google registration with workspace selection
  completeGoogleRegistration(googleUser: any, tenantCode?: string, workspaceCode?: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/google/complete-registration`, {
      googleUser,
      tenantCode: tenantCode || undefined,
      workspaceCode
    });
  }

  // Dispatch logout action
  logout(): void {
    this.store.dispatch(logout());
  }

  // Get token from store
  getToken(): string | null {
    let token: string | null = null;
    this.store.select(selectAuthToken).subscribe(t => token = t).unsubscribe();
    // Fallback to localStorage if store doesn't have it yet
    return token || localStorage.getItem(this.TOKEN_KEY);
  }

  // Selectors for components to use
  getCurrentUser$() {
    return this.store.select(selectCurrentUser);
  }

  getIsAuthenticated$() {
    return this.store.select(selectIsAuthenticated);
  }

  // Synchronous getters (for guards/interceptors that need immediate values)
  getCurrentUser(): User | null {
    let user: User | null = null;
    this.store.select(selectCurrentUser).subscribe(u => user = u).unsubscribe();
    return user;
  }

  isAuthenticated(): boolean {
    let isAuth = false;
    this.store.select(selectIsAuthenticated).subscribe(auth => isAuth = auth).unsubscribe();
    return isAuth;
  }

  // Load user from storage on app init
  private loadUserFromStorage(): void {
    this.store.dispatch(loadUserFromStorage());
  }
}
