import { Routes } from "@angular/router";

export const WORKSPACES_ROUTES: Routes = [
    {
        path: '',
        loadComponent: () => import('./workspace-list/workspace-list.component').then(m => m.WorkspaceListComponent)
    },
    {
        path: 'manage',
        loadComponent: () => import('./workspace-list/workspace-list.component').then(m => m.WorkspaceListComponent)
    }
]