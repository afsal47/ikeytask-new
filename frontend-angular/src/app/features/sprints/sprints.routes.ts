import { Routes } from '@angular/router';

export const SPRINT_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./sprint-list/sprint-list.component').then(m => m.SprintListComponent)
  }
];
