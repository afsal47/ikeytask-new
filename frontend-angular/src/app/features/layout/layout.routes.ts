import { Routes } from "@angular/router";
import { LayoutComponent } from "./layout.component";
import { PermissionGuard } from "../../core/guards/permission.guard";

export const LAYOUT_ROUTES: Routes = [
  {
    path: "",
    component: LayoutComponent,
    children: [
      {
        path: "dashboard",
        loadComponent: () =>
          import("./dashboard/dashboard.component").then(
            (m) => m.DashboardComponent
          ),
      },
      {
        // Profile page, as in the production bundle (chunk-HCILUE5N.js): no guard
        path: "profile",
        loadComponent: () =>
          import("../profile/profile.component").then(
            (m) => m.ProfileComponent
          ),
      },
      {
        path: "projects",
        // No guard, matching the production bundle (chunk-HCILUE5N.js). The global permission list is empty once the
        // layout has loaded (FRONTEND_GAP_REPORT.md section 3), so a projects.view guard would lock everyone out.
        loadChildren: () =>
          import("../projects/projects.routes").then((m) => m.PROJECT_ROUTES),
      },
      {
        path: "tasks",
        // No permission guard - all workspace members should be able to see their own assigned tasks
        loadChildren: () =>
          import("../tasks/tasks.routes").then((m) => m.TASK_ROUTES),
      },
      {
        path: "users",
        canActivate: [PermissionGuard],
        data: { permission: 'users.view' },
        loadChildren: () =>
          import("../users/users.routes").then((m) => m.USER_ROUTES),
      },
      {
        path: "sprints",
        canActivate: [PermissionGuard],
        data: { permission: 'sprints.view' },
        loadChildren: () =>
          import("../sprints/sprints.routes").then((m) => m.SPRINT_ROUTES),
      },
      {
        path: "workspaces",
        canActivate: [PermissionGuard],
        data: { permission: 'workspaces.view' },
        loadChildren: () =>
          import("@features/workspaces/workspaces.routes").then(
            (m) => m.WORKSPACES_ROUTES
          ),
      },
      {
        path: "shifts",
        loadChildren: () =>
          import("../shifts/shifts.routes").then(
            (m) => m.SHIFT_ROUTES
          ),
      },
      {
        path: "",
        redirectTo: "dashboard",
        pathMatch: "full",
      },
    ],
  },
];
