import { Component, signal, effect, inject, computed, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterOutlet, NavigationEnd } from '@angular/router';
import { Store } from '@ngrx/store';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs/operators';
import { MenuItem } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { AuthService } from '../../core/services/auth.service';
import { ProjectService } from '../../core/services/project.service';
import { Workspace, WorkspaceService } from '@core/services/workspace.service';
import { WorkspaceStateService } from '../../core/services/workspace-state.service';
import { PermissionService } from '../../core/services/permission.service';
import { AppState } from '../../core/state';
import { selectCurrentUser, selectPermissions } from '../../core/state/auth';
import { updateActiveWorkspacePermissions } from '../../core/state/auth/auth.actions';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMenuModule } from 'ng-zorro-antd/menu';
import { NzToolTipModule } from 'ng-zorro-antd/tooltip';
import { NzDropDownModule } from 'ng-zorro-antd/dropdown';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzAvatarModule } from 'ng-zorro-antd/avatar';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterOutlet,
    ButtonModule,
    NzButtonModule,
    NzIconModule,
    NzMenuModule,
    NzToolTipModule,
    NzDropDownModule,
    NzDividerModule,
    NzAvatarModule
  ],
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.scss'
})
export class LayoutComponent {
  private store = inject(Store<AppState>);
  private permissionService = inject(PermissionService);

  // Signals to control dropdown visibility
  workspaceDropdownVisible = signal(false);
  profileDropdownVisible = signal(false);

  // Get current user and permissions from store as signals
  currentUser = toSignal(this.store.select(selectCurrentUser), { initialValue: null });
  permissions = toSignal(this.store.select(selectPermissions), { initialValue: [] });
  selectedProjectId = signal<number | null>(null);
  selectedProjectName = signal<string>('');
  showTools = signal(false);
  workspaces = signal<Workspace[]>([]);
  loading = signal(false);
  error = signal<string | null>(null);
  isCollapsed = signal(false);

  // Expose workspaceStateService to template for active class binding
  workspaceStateService = inject(WorkspaceStateService);

  // Navigation menu items - using signal for better reactivity
  navigationItems = signal<MenuItem[]>([]);

  // Computed signal for active workspace
  activeWorkspace = computed(() => {
    const activeId = this.workspaceStateService.activeWorkspaceId();
    return this.workspaces().find(ws => ws.id === activeId) || null;
  });

  // Initialize menu items
  private initializeMenuItems(): void {
    const activeWorkspaceId = this.workspaceStateService.activeWorkspaceId();

    const items: MenuItem[] = [
      {
        label: 'Dashboard',
        icon: 'pi pi-home',
        routerLink: '/dashboard',
        routerLinkActiveOptions: { exact: false },
        visible: true // Dashboard always visible
      }
    ];

    // My Work - always visible, regardless of workspace selection
    // All users should be able to see their own assigned tasks
    items.push({
      label: 'My Work',
      icon: 'schedule',
      routerLink: '/tasks',
      routerLinkActiveOptions: { exact: false },
      visible: true
    });

    // Workspace items, matching the production bundle (chunk-HCILUE5N.js): Projects whenever a workspace is active
    // (no permission check), Shifts only for the workspace owner. The bundle has no Members item.
    if (activeWorkspaceId) {
      items.push({
        label: 'Projects',
        icon: 'pi pi-folder',
        routerLink: '/projects',
        routerLinkActiveOptions: { exact: false },
        visible: true
      });

      items.push({
        label: 'Shifts',
        icon: 'pi pi-clock',
        routerLink: '/shifts',
        routerLinkActiveOptions: { exact: false },
        visible: this.workspaceStateService.activeWorkspaceIsOwner()
      });
    }

    this.navigationItems.set(items);
  }

  getWorkspacesForDropdown(): { owned: Workspace[]; member: Workspace[] } {
    const allWorkspaces = this.workspaces();
    const user = this.currentUser();
    const rawUserId = user?.id;

    if (rawUserId == null) {
      return { owned: [], member: allWorkspaces };
    }

    // Number() on both sides, as in the bundle, so a string id still matches.
    const userId = Number(rawUserId);
    const owned = allWorkspaces.filter(ws => Number(ws.ownerId) === userId);
    const member = allWorkspaces.filter(ws => Number(ws.ownerId) !== userId);

    return { owned, member };
  }

  constructor(
    private authService: AuthService,
    private router: Router,
    private projectService: ProjectService,
    private workspaceService: WorkspaceService
  ) {
    // Listen to route changes to detect project selection
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd)
    ).subscribe(() => {
      this.checkProjectRoute();
    });

    // Check initial route
    this.checkProjectRoute();

    // Watch for user changes to reload workspaces - must be in constructor (injection context)
    effect(() => {
      const user = this.currentUser();
      if (user) {
        this.loadWorkspaces();
      }
    });

    // Watch for workspaces and permissions changes to update menu
    effect(() => {
      this.workspaces(); // Trigger when workspaces change
      this.permissions(); // Trigger when permissions change
      this.initializeMenuItems();
    });
  }

  ngOnInit(): void {
    // Check if workspace refresh is needed (e.g., after accepting invitation)
    const needsRefresh = sessionStorage.getItem('workspaces_refresh') === 'true';
    if (needsRefresh) {
      sessionStorage.removeItem('workspaces_refresh');
      // Force refresh from API
      this.loadWorkspaces(true);
    } else {
      this.loadWorkspaces();
    }
    
    // Load active workspace from storage if exists
    this.workspaceStateService.loadActiveWorkspaceFromStorage();
    // Initialize menu items
    this.initializeMenuItems();
  }

  // loadWorkspaces, loadWorkspacesFromAPI and syncActiveWorkspaceIsOwner match the production bundle (chunk-HCILUE5N.js).
  loadWorkspaces(forceRefresh: boolean = false): void {
    const user = this.currentUser();
    if (!user) {
      this.error.set('User not authenticated');
      return;
    }

    // If forceRefresh is true, always fetch from API
    if (forceRefresh) {
      this.loadWorkspacesFromAPI(user.tenantId);
      return;
    }

    // Use the workspaces from the login response, but only while the list is still empty
    if (this.workspaces().length === 0 && user.workspaces && user.workspaces.length > 0) {
      const mappedWorkspaces: Workspace[] = user.workspaces.map(ws => ({
        id: ws.id,
        tenantId: user.tenantId || ws.tenantId || 0,
        ownerId: ws.ownerId,
        workspaceCode: ws.workspaceCode,
        workspaceName: ws.workspaceName,
        description: ws.description,
        status: ws.status,
        subscriptionTier: ws.subscriptionTier,
        maxProjects: ws.maxProjects,
        maxStorageMB: ws.maxStorageMB,
        currentStorageMB: ws.currentStorageMB,
        createdDate: new Date().toISOString(),
        updatedDate: new Date().toISOString(),
        isOwner: ws.isOwner ?? ws.ownerId === user?.id,
      }));
      this.workspaces.set(mappedWorkspaces);
      this.syncActiveWorkspaceIsOwner();

      const activeWorkspaceId = this.workspaceStateService.activeWorkspaceId();
      if (activeWorkspaceId) {
        this.syncActiveWorkspaceIsOwner();
        this.store.dispatch(updateActiveWorkspacePermissions({ workspaceId: activeWorkspaceId }));
      } else if (mappedWorkspaces.length > 0) {
        // No active workspace yet: activate the first one
        const first = mappedWorkspaces[0];
        this.workspaceStateService.setActiveWorkspace(first.id, first.isOwner ?? true);
        this.store.dispatch(updateActiveWorkspacePermissions({ workspaceId: first.id }));
      }
      this.initializeMenuItems();
      return;
    }

    // Fallback to the API, only while no workspaces are loaded yet
    if (this.workspaces().length === 0) {
      this.loadWorkspacesFromAPI(user.tenantId || undefined);
    }
  }

  /**
   * Load workspaces from API
   */
  private loadWorkspacesFromAPI(tenantId?: number): void {
    const user = this.currentUser();
    if (!user) {
      this.error.set('User not authenticated');
      this.loading.set(false);
      return;
    }

    // The backend endpoint uses userId from JWT token, so tenantId parameter is just for route matching
    // We can use tenantId if available, otherwise use 0 as a placeholder (backend ignores it)
    const tenantIdParam = tenantId || user.tenantId || 0;

    this.loading.set(true);
    this.error.set(null);

    this.workspaceService.getByTenant(tenantIdParam).subscribe({
      next: (data) => {
        const workspacesWithOwner = data.map(ws => ({
          ...ws,
          ownerId: ws.ownerId || undefined,
          isOwner: ws.isOwner ?? false,
        }));
        this.workspaces.set(workspacesWithOwner);
        this.loading.set(false);

        let activeWorkspaceId = this.workspaceStateService.activeWorkspaceId();
        if (!activeWorkspaceId && workspacesWithOwner.length > 0) {
          const first = workspacesWithOwner[0];
          this.workspaceStateService.setActiveWorkspace(first.id, first.isOwner ?? false);
          activeWorkspaceId = first.id;
        }
        this.syncActiveWorkspaceIsOwner();
        if (activeWorkspaceId) {
          this.store.dispatch(updateActiveWorkspacePermissions({ workspaceId: activeWorkspaceId }));
        }
        this.initializeMenuItems();
      },
      error: (err) => {
        this.error.set('Failed to load workspaces');
        this.loading.set(false);
        console.error('Error loading workspaces:', err);
      }
    });
  }

  /**
   * Copy the active workspace's isOwner into WorkspaceStateService (true when the workspace isn't in the list).
   */
  private syncActiveWorkspaceIsOwner(): void {
    const activeId = this.workspaceStateService.activeWorkspaceId();
    const ws = this.workspaces().find(w => w.id === activeId);
    this.workspaceStateService.activeWorkspaceIsOwner.set(ws?.isOwner ?? true);
  }

  /**
   * Handle workspace dropdown visibility change - fetch fresh workspaces when opened
   */
  onWorkspaceDropdownVisible(visible: boolean): void {
    this.workspaceDropdownVisible.set(visible);
    if (visible) {
      // When dropdown opens, always fetch fresh workspaces from API
      console.log('[Layout] Workspace dropdown opened, fetching fresh workspaces...');
      this.loadWorkspaces(true);
    }
  }
  checkProjectRoute(): void {
    const urlSegments = this.router.url.split('/');
    const projectIndex = urlSegments.indexOf('projects');

    if (projectIndex !== -1 && urlSegments[projectIndex + 1]) {
      const projectIdStr = urlSegments[projectIndex + 1].split('?')[0];
      const projectId = parseInt(projectIdStr, 10);

      if (!isNaN(projectId)) {
        this.selectedProjectId.set(projectId);
        this.showTools.set(true);
        this.loadProjectName(projectId);
      } else {
        this.clearProjectSelection();
      }
    } else {
      this.clearProjectSelection();
    }
  }

  loadProjectName(projectId: number): void {
    this.projectService.getById(projectId).subscribe({
      next: (project) => {
        if (project?.projectName) {
          this.selectedProjectName.set(project.projectName);
        } else {
          this.selectedProjectName.set('Project');
        }
      },
      error: () => {
        this.selectedProjectName.set('Project');
      }
    });
  }

  clearProjectSelection(): void {
    this.selectedProjectId.set(null);
    this.selectedProjectName.set('');
    this.showTools.set(false);
  }


  // Check if route is active
  isActiveRoute(routerLink: string | string[] | undefined): boolean {
    if (!routerLink) return false;
    const link = Array.isArray(routerLink) ? routerLink[0] : routerLink;
    return this.router.url.startsWith(link);
  }

  // Execute menu item command
  executeCommand(item: MenuItem, event: Event): void {
    if (item.command) {
      item.command({ originalEvent: event, item });
    }
  }

  logout(): void {
    this.authService.logout();
  }

  getUserInitials(): string {
    const user = this.currentUser();
    if (!user?.userName) return 'U';

    const names = user.userName.split(' ');
    if (names.length >= 2) {
      return (names[0][0] + names[names.length - 1][0]).toUpperCase();
    }
    return user.userName.substring(0, 2).toUpperCase();
  }

  /** Profile picture for the sidebar avatars (bundle: `currentUser()?.profilePicture ?? undefined`). */
  get userAvatarSrc(): string | undefined {
    return this.currentUser()?.profilePicture ?? undefined;
  }

  navigateToProjectTool(tool: string): void {
    const projectId = this.selectedProjectId();
    if (projectId) {
      this.router.navigate(['/projects', projectId, tool]);
    }
  }

  /**
   * Handle workspace click - set active workspace and stay on current page if accessible
   */
  onWorkspaceClick(workspaceId: number, event: Event): void {
    event.preventDefault();
    event.stopPropagation();

    // Clicking the already-active workspace only closes the dropdowns (bundle behavior)
    if (this.workspaceStateService.activeWorkspaceId() === workspaceId) {
      this.workspaceDropdownVisible.set(false);
      this.profileDropdownVisible.set(false);
      return;
    }

    // Set the active workspace in the service, with the target workspace's isOwner
    const target = this.workspaces().find(ws => ws.id === workspaceId);
    this.workspaceStateService.setActiveWorkspace(workspaceId, target?.isOwner ?? false);

    // Update permissions for the active workspace
    this.store.dispatch(updateActiveWorkspacePermissions({ workspaceId }));

    // Re-initialize menu items to reflect new permissions
    this.initializeMenuItems();

    // Close both dropdowns when workspace is selected
    this.workspaceDropdownVisible.set(false);
    this.profileDropdownVisible.set(false);

    // Check if current route is accessible with new permissions
    const currentRoute = this.router.url;
    const requiredPermission = this.getRequiredPermissionForRoute(currentRoute);

    // KNOWN GAP (matches production bundle behavior, not a recovery bug): on /projects the required permission is
    // projects.view, which is never in the store after the switch (permissions are [], see FRONTEND_GAP_REPORT.md
    // section 3), so switching workspace while on a projects page always redirects to /dashboard.
    // Preserved to match production; flagged for a deliberate fix decision later.
    if (requiredPermission) {
      // Wait a moment for permissions to update, then check
      setTimeout(() => {
        const hasPermission = this.permissions().includes(requiredPermission);
        if (!hasPermission) {
          // Redirect to dashboard if route is not accessible
          console.log(`Route ${currentRoute} not accessible in workspace ${workspaceId}, redirecting to dashboard`);
          this.router.navigate(['/dashboard']);
        }
        // If accessible, stay on current page (no navigation needed)
      }, 100);
    } else {
      // No permission required for current route, stay on page
      // Dashboard and other public routes don't need specific permissions
    }
  }

  /**
   * Get the required permission for a route
   * This is a simple mapping - can be enhanced later
   */
  private getRequiredPermissionForRoute(route: string): string | null {
    if (route.startsWith('/projects')) return 'projects.view';
    // /tasks route is accessible to all members (for "My Work" view)
    // No permission required - all workspace members should see their assigned tasks
    // if (route.startsWith('/tasks')) return 'tasks.view';
    if (route.startsWith('/users')) return 'users.view';
    if (route.startsWith('/workspaces')) return 'workspaces.view';
    if (route.startsWith('/sprints')) return 'sprints.view';
    return null; // Dashboard and other routes don't require specific permissions
  }

  /**
   * Map PrimeIcons to NG-ZORRO Icons
   */
  mapIcon(icon: string | undefined): string {
    if (!icon) return '';

    const iconMap: { [key: string]: string } = {
      'pi pi-home': 'home',
      'pi pi-folder': 'folder',
      'pi pi-users': 'team',
      'pi pi-shield': 'safety-certificate',
      'pi pi-clock': 'clock-circle',
      'pi pi-star': 'star',
      'pi pi-building': 'bank',
      'pi pi-plus-circle': 'plus-circle',
      'pi pi-cog': 'setting',
      'pi pi-sign-out': 'logout',
      'pi pi-briefcase': 'briefcase'
    };

    // If the icon comes from PrimeIcons, map it to an Ant Design icon
    if (iconMap[icon]) {
      return iconMap[icon];
    }

    // If the icon is already an Ant Design icon name (possibly with -o suffix),
    // normalize it by removing any trailing "-o" which is not used in v19
    if (icon.endsWith('-o')) {
      return icon.slice(0, -2);
    }

    // Fallback: if it's a Prime icon pattern, strip the prefix
    if (icon.startsWith('pi pi-')) {
      return icon.replace('pi pi-', '');
    }

    return icon;
  }

  toggleCollapsed(): void {
    this.isCollapsed.set(!this.isCollapsed());
  }
}
