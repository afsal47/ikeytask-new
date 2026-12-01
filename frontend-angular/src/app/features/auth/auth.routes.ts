import { Routes } from '@angular/router';

export const AUTH_ROUTES: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'register',
    loadComponent: () => import('./register/register.component').then(m => m.RegisterComponent)
  },
  {
    path: 'verify-otp',
    loadComponent: () => import('./verify-otp/verify-otp.component').then(m => m.VerifyOTPComponent)
  },
  {
    path: 'forgot-password',
    loadComponent: () => import('./forgot-password/forgot-password.component').then(m => m.ForgotPasswordComponent)
  },
  {
    path: 'reset-password',
    loadComponent: () => import('./reset-password/reset-password.component').then(m => m.ResetPasswordComponent)
  },
  {
    path: 'setup-profile',
    loadComponent: () => import('./setup-profile/setup-profile.component').then(m => m.SetupProfileComponent)
  },
  {
    path: 'setup-preferences',
    loadComponent: () => import('./setup-preferences/setup-preferences.component').then(m => m.SetupPreferencesComponent)
  },
  {
    path: 'google/select-workspace',
    loadComponent: () => import('./google-select-workspace/google-select-workspace.component').then(m => m.GoogleSelectWorkspaceComponent)
  },
  {
    path: 'google/callback',
    loadComponent: () => import('./google-callback/google-callback.component').then(m => m.GoogleCallbackComponent)
  },
  {
    path: 'accept-invitation',
    loadComponent: () => import('./accept-invitation/accept-invitation.component').then(m => m.AcceptInvitationComponent)
  },
  {
    path: 'accept-project-invitation',
    loadComponent: () => import('./accept-project-invitation/accept-project-invitation.component').then(m => m.AcceptProjectInvitationComponent)
  },
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  }
];
