import { Routes } from '@angular/router';

export const SHIFT_ROUTES: Routes = [
  {
    path: 'templates',
    loadComponent: () => import('./shift-templates/shift-templates.component').then(m => m.ShiftTemplatesComponent)
  },
  {
    path: 'user-shifts',
    loadComponent: () => import('./user-shifts/user-shifts.component').then(m => m.UserShiftsComponent)
  },
  {
    path: '',
    redirectTo: 'templates',
    pathMatch: 'full'
  }
];

