import { Component, OnInit, OnDestroy, signal, effect, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/operators';
import { Subject, takeUntil } from 'rxjs';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextarea } from 'primeng/inputtextarea';
import { CalendarModule } from 'primeng/calendar';
import { DropdownModule } from 'primeng/dropdown';
import { TagModule } from 'primeng/tag';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { TooltipModule } from 'primeng/tooltip';
import { ProjectService, Project } from '../../../core/services/project.service';
import { AuthService } from '../../../core/services/auth.service';
import { WorkspaceStateService } from '../../../core/services/workspace-state.service';
import { HasPermissionDirective } from '../../../core/directives/has-permission.directive';

@Component({
  selector: 'app-project-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    HasPermissionDirective,
    ButtonModule,
    TableModule,
    DialogModule,
    InputTextModule,
    InputTextarea,
    CalendarModule,
    DropdownModule,
    TagModule,
    ProgressSpinnerModule,
    TooltipModule,
    IconFieldModule,
    InputIconModule
  ],
  templateUrl: './project-list.component.html',
  styleUrl: './project-list.component.scss'
})
export class ProjectListComponent implements OnInit, OnDestroy {
  private projectsSignal = signal<Project[]>([]);
  loading = signal(true);
  showCreateModal = signal(false);
  isProjectsExpanded = signal(true);
  private destroy$ = new Subject<void>();

  // Computed signal that always returns an array
  projects = computed(() => {
    const value = this.projectsSignal();
    return Array.isArray(value) ? value : [];
  });

  // Expose workspaceStateService to template
  workspaceStateService = inject(WorkspaceStateService);
  activeWorkspaceId = this.workspaceStateService.activeWorkspaceId;

  newProject: Partial<Project> = {
    projectName: '',
    description: '',
    startDate: new Date().toISOString().split('T')[0],
    status: 'Active'
  };

  statusOptions = [
    { label: 'Active', value: 'Active' },
    { label: 'Completed', value: 'Completed' },
    { label: 'Archived', value: 'Archived' }
  ];

  constructor(
    private projectService: ProjectService,
    private authService: AuthService,
    private router: Router
  ) {
    // Watch for activeWorkspaceId changes and reload projects
    effect(() => {
      const workspaceId = this.workspaceStateService.activeWorkspaceId();
      // Reload projects when workspace changes
      this.loadProjects();
    }, { allowSignalWrites: true });
  }

  ngOnInit(): void {
    this.loadProjects();

    // Reload projects when navigating to this page (in case workspace changed)
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      filter(() => this.router.url === '/projects'),
      takeUntil(this.destroy$)
    ).subscribe(() => {
      this.loadProjects();
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadProjects(): void {
    this.loading.set(true);

    // Ensure projects is always an array
    this.projectsSignal.set([]);

    // Check if there's an active workspace
    const activeWorkspaceId = this.workspaceStateService.activeWorkspaceId();

    if (activeWorkspaceId) {
      // Fetch projects for the active workspace
      this.projectService.getByWorkspace(activeWorkspaceId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (projects) => {
            // Ensure we always set an array
            const projectsArray = Array.isArray(projects) ? projects : [];
            this.projectsSignal.set(projectsArray);
            this.loading.set(false);
          },
          error: (err) => {
            console.error('Error fetching projects by workspace:', err);
            this.loading.set(false);
            this.projectsSignal.set([]);
          }
        });
    } else {
      // No active workspace, fetch all projects
      this.projectService.getAll()
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (projects) => {
            // Ensure we always set an array
            const projectsArray = Array.isArray(projects) ? projects : [];
            this.projectsSignal.set(projectsArray);
            this.loading.set(false);
          },
          error: (err) => {
            console.error('Error fetching all projects:', err);
            this.loading.set(false);
            this.projectsSignal.set([]);
          }
        });
    }
  }

  toggleProjectsSection(): void {
    this.isProjectsExpanded.update(value => !value);
  }

  openCreateModal(): void {
    this.showCreateModal.set(true);
  }

  closeCreateModal(): void {
    this.showCreateModal.set(false);
    this.resetNewProject();
  }

  resetNewProject(): void {
    this.newProject = {
      projectName: '',
      description: '',
      startDate: new Date().toISOString().split('T')[0],
      status: 'Active'
    };
  }

  createProject(): void {
    if (!this.newProject.projectName) {
      return;
    }
    const newProjectPayload = {
      ...this.newProject,
      startDate: typeof this.newProject.startDate === 'string'
        ? this.newProject.startDate
        : this.newProject.startDate ? new Date(this.newProject.startDate).toISOString().split('T')[0] : undefined,
      endDate: typeof this.newProject.endDate === 'string'
        ? this.newProject.endDate
        : this.newProject.endDate ? new Date(this.newProject.endDate).toISOString().split('T')[0] : undefined,
      workspaceId: this.workspaceStateService.activeWorkspaceId()
    };

    this.projectService.create(newProjectPayload).subscribe({
      next: () => {
        this.loadProjects();
        this.closeCreateModal();
      }
    });
  }

  getUserInitials(userName: string): string {
    if (!userName) return 'U';

    const names = userName.split(' ');
    if (names.length >= 2) {
      return (names[0][0] + names[names.length - 1][0]).toUpperCase();
    }
    return userName.substring(0, 2).toUpperCase();
  }

  getCurrentUserName(): string {
    const user = this.authService.getCurrentUser();
    return user?.userName || 'User';
  }

  navigateToProject(projectId: number): void {
    this.router.navigate(['/projects', projectId]);
  }

  getStatusBadgeClass(status: string): string {
    const statusMap: { [key: string]: string } = {
      'Active': 'badge-success',
      'Completed': 'badge-primary',
      'Archived': 'badge-secondary'
    };
    return statusMap[status] || 'badge-secondary';
  }

  getSprintStatusBadgeClass(status: string): string {
    const statusMap: { [key: string]: string } = {
      'Planning': 'badge-secondary',
      'Active': 'badge-success',
      'Completed': 'badge-primary'
    };
    return statusMap[status] || 'badge-secondary';
  }

  getStatusSeverity(status: string): string {
    const severityMap: { [key: string]: string } = {
      'Active': 'success',
      'Completed': 'info',
      'Archived': 'secondary',
      'New': 'warning'
    };
    return severityMap[status] || 'secondary';
  }
}
