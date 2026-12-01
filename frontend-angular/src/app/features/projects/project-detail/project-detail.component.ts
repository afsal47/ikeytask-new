import { Component, OnInit, OnDestroy, signal, ViewChildren, ViewChild, QueryList, ElementRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink, NavigationEnd } from '@angular/router';
import { ProjectService, Project } from '../../../core/services/project.service';
import { TaskService, Task } from '../../../core/services/task.service';
import { UserService, User } from '../../../core/services/user.service';
import { AuthService } from '../../../core/services/auth.service';
import { WorkspaceStateService } from '../../../core/services/workspace-state.service';
import { TimerService } from '../../../core/services/timer.service';
import { TypesService, ProjectTaskType } from '../../../core/services/types.service';
import { AttachmentService, TaskAttachment } from '../../../core/services/attachment.service';
import { TodoService, ProjectTodo, CreateProjectTodoDto, UpdateProjectTodoDto, ConvertTodosDto } from '../../../core/services/todo.service';
import { ReportsService, ProjectAnalysis, TaskTimeAnalysis } from '../../../core/services/reports.service';
import { Permission } from '../../../core/services/project.service';
import { EditTypesModalComponent } from '../../../shared/components/edit-types-modal/edit-types-modal.component';
import { ProjectToolsSidebarComponent } from '../project-tools-sidebar/project-tools-sidebar.component';
import { TaskDetailPanelComponent } from '../../tasks/task-detail-panel/task-detail-panel.component';
import { TaskCalendarComponent } from '../../tasks/task-calendar/task-calendar.component';
// import { RichTextEditorComponent } from '../../../shared/components/rich-text-editor/rich-text-editor.component';
import { HasPermissionDirective } from '../../../core/directives/has-permission.directive';
import { environment } from '../../../../environments/environment';
import { Subject } from 'rxjs';
import { takeUntil, filter } from 'rxjs/operators';
import {
  TASK_STATUS_OPTIONS,
  TASK_PRIORITY_OPTIONS,
  TASK_TYPE_OPTIONS,
  ESTIMATED_TIME_OPTIONS,
  REPEAT_OPTIONS,
  StatusOption,
  PriorityOption,
  TaskTypeOption,
  TimeOption,
  RepeatOption
} from '../../../core/constants/task.constants';

import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { DropdownModule } from 'primeng/dropdown';
import { CalendarModule } from 'primeng/calendar';
import { CheckboxModule } from 'primeng/checkbox';
import { TagModule } from 'primeng/tag';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { NzMessageModule, NzMessageService } from 'ng-zorro-antd/message';
import { OverlayPanelModule } from 'primeng/overlaypanel';
import { TooltipModule } from 'primeng/tooltip';
import { InputNumberModule } from 'primeng/inputnumber';
import { EditorModule } from 'primeng/editor';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzToolTipModule } from 'ng-zorro-antd/tooltip';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzSpaceModule } from 'ng-zorro-antd/space';
import { NzBadgeModule } from 'ng-zorro-antd/badge';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzAvatarModule } from 'ng-zorro-antd/avatar';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzGridModule } from 'ng-zorro-antd/grid';

@Component({
  selector: 'app-project-detail',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    ProjectToolsSidebarComponent,
    TaskDetailPanelComponent,
    TaskCalendarComponent,
    // RichTextEditorComponent, 
    EditTypesModalComponent,
    HasPermissionDirective,
    ButtonModule,
    TableModule,
    DialogModule,
    InputTextModule,
    DropdownModule,
    CalendarModule,
    CheckboxModule,
    TagModule,
    ProgressSpinnerModule,
    NzMessageModule,
    OverlayPanelModule,
    TooltipModule,
    InputNumberModule,
    EditorModule,
    NzModalModule,
    NzInputModule,
    NzInputNumberModule,
    NzButtonModule,
    NzFormModule,
    NzSelectModule,
    NzDatePickerModule,
    NzCheckboxModule,
    NzIconModule,
    NzToolTipModule,
    NzCardModule,
    NzSpaceModule,
    NzBadgeModule,
    NzTagModule,
    NzAvatarModule,
    NzTableModule,
    NzDividerModule,
    NzEmptyModule,
    NzGridModule
  ],
  templateUrl: './project-detail.component.html',
  styleUrl: './project-detail.component.scss',
  providers: [NzMessageService]
})
export class ProjectDetailComponent implements OnInit, OnDestroy {
  @ViewChild('taskNameInput') taskNameInput!: ElementRef;
  @ViewChildren('subtaskInput') subtaskInputs!: QueryList<ElementRef>;
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;
  @ViewChild(TaskCalendarComponent) taskCalendar?: TaskCalendarComponent;

  project = signal<Project | null>(null);
  tasks = signal<Task[]>([]);
  users = signal<User[]>([]);
  projectRoles = signal<any[]>([]);
  loadingProjectRoles = signal(false);
  todos = signal<ProjectTodo[]>([]);
  convertedTodos = signal<ProjectTodo[]>([]);
  selectedTodoIds = signal<number[]>([]);
  loading = signal(false); // Start as false, only set to true when actually loading
  loadingTasks = signal(false);
  loadingTodos = signal(false);
  loadingAnalysis = signal(false);
  projectAnalysis = signal<ProjectAnalysis | null>(null);
  taskTimeAnalysis = signal<TaskTimeAnalysis | null>(null);
  loadingTaskAnalysis = signal(false);
  dateFilterStart = signal<Date | null>(null);
  dateFilterEnd = signal<Date | null>(null);
  activeToolTab = signal('tasks');

  // Per-project permissions (GET projects/:id/permissions), as in the production bundle (chunk-K7MWICAL.js).
  // All tab and action gating on this page reads these, not the global permission store.
  projectPermissions = signal<string[]>([]);
  canMembersCreate = signal(false);
  canMembersEdit = signal(false);
  canMembersDelete = signal(false);
  canCreateTodo = signal(false);
  canEditTodo = signal(false);
  canDeleteTodo = signal(false);
  canConvertTodosToTask = signal(false);
  viewMode = signal<'table' | 'kanban'>('table');
  // Header timer on the Tasks tab, as in the production bundle (chunk-K7MWICAL.js)
  headerTimerRunning = signal(false);
  headerTimerSeconds = signal(0);
  private headerTimerInterval: ReturnType<typeof setInterval> | null = null;
  projectId = signal<number | null>(null);
  selectedTaskId = signal<number | null>(null);
  showTaskPanel = signal(false);
  showCreateModal = signal(false);
  showMemberModal = signal(false);
  showInvitationModal = signal(false);
  showInvitationList = signal(false);
  invitations = signal<any[]>([]);
  // Members tab, as in the production bundle (chunk-K7MWICAL.js)
  projectMembers = signal<any[]>([]);
  loadingMembers = signal(false);
  invitationEmailSuggestions = signal<string[]>([]);
  showChangeMemberRoleModal = signal(false);
  changingMember = signal<any | null>(null);
  changingMemberRoleId: number | null = null;
  showTodoModal = signal(false);
  showConvertModal = signal(false);
  showEditTypesModal = signal(false);
  editingTodoId = signal<number | null>(null);
  showRoleModal = signal(false);
  showEditRoleModal = signal(false);
  showProjectRolePermissionsModal = signal(false);
  editingRoleId = signal<number | null>(null);
  currentProjectRoleId = signal<number | null>(null);
  roleName = '';
  roleDescription = '';
  roleDisplayOrder: number | null = null;
  
  // Permissions
  permissions = signal<Permission[]>([]);
  selectedProjectRolePermissionIds = signal<number[]>([]);
  groupedPermissions = signal<{ [category: string]: Permission[] }>({});
  permissionCategories = signal<string[]>([]);
  uniqueActions = signal<string[]>([]);
  isEditMode = signal(false);
  editingTaskId = signal<number | null>(null);
  showStatusDropdown = signal(false);
  showTypeDropdown = signal(false);
  showEstimatedTimeDropdown = signal(false);
  showPriorityDropdown = signal(false);
  showRepeatDropdown = signal(false);
  showCustomRepeatModal = signal(false);
  showUnsavedChangesModal = signal(false);
  taskTypes = signal<ProjectTaskType[]>([]);
  combinedTaskTypes = signal<any[]>([]);  // Combined default + custom types

  private message = inject(NzMessageService);
  private modal = inject(NzModalService);
  private timerService = inject(TimerService);
  private workspaceStateService = inject(WorkspaceStateService);

  // Validation errors
  validationErrors = {
    taskTitle: false,
    taskType: false,
    status: false,
    assignedTo: false,
    estimatedHours: false,
    dueDate: false,
    priority: false,
    startDate: false
  };

  // Use shared constants for consistency across the application
  statusOptions: StatusOption[] = TASK_STATUS_OPTIONS;
  priorityOptions: PriorityOption[] = TASK_PRIORITY_OPTIONS;
  estimatedTimeOptions: TimeOption[] = ESTIMATED_TIME_OPTIONS;
  repeatOptions: RepeatOption[] = REPEAT_OPTIONS;

  isCustomTimeInput = false;
  customTimeUnit: 'hours' | 'minutes' = 'hours';
  customTimeValue: number = 0;

  selectedRepeat: string | null = null;

  // Custom repeat form data
  customRepeatData = {
    frequency: 1,
    unit: 'days',
    selectedWeekdays: [] as number[],
    endType: 'never',
    endDate: '',
    occurrences: 1
  };

  subtasks: Array<{ name: string; isCompleted: boolean }> = [];
  selectedFiles: File[] = [];
  uploadingFiles = signal(false);
  existingAttachments = signal<TaskAttachment[]>([]);

  // Track if form has been modified
  hasUnsavedChanges = false;
  initialFormState: string = '';

  newTask: Partial<Task> = {
    taskTitle: '',
    taskDescription: '',
    taskType: 'Feature',
    priority: 'None',
    status: 'Scheduled'
  };

  newMember: { userId?: number; projectRoleId?: number } = {};
  newInvitation: { email?: string; projectRoleId?: number } = {};
  newTodo: CreateProjectTodoDto = { projectId: 0, title: '' };
  convertTaskData: ConvertTodosDto['taskData'] = { taskTitle: '' };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private projectService: ProjectService,
    private taskService: TaskService,
    private userService: UserService,
    private authService: AuthService,
    private typesService: TypesService,
    private attachmentService: AttachmentService,
    private todoService: TodoService,
    private reportsService: ReportsService
  ) { }

  closeAllDropdowns(): void {
    this.showStatusDropdown.set(false);
    this.showTypeDropdown.set(false);
    this.showEstimatedTimeDropdown.set(false);
    this.showPriorityDropdown.set(false);
    this.showRepeatDropdown.set(false);
  }

  handleModalClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;

    // Check if click is outside dropdowns
    const isInsideDropdown = target.closest('.custom-select-wrapper') ||
      target.closest('.custom-select-dropdown') ||
      target.closest('.repeat-dropdown-container') ||
      target.closest('.repeat-dropdown');

    if (!isInsideDropdown) {
      this.closeAllDropdowns();
    }
  }

  positionDropdown(): void {
    // Find all open dropdowns and position them relative to their triggers
    const dropdowns = document.querySelectorAll('.custom-select-dropdown');
    dropdowns.forEach((dropdown: Element) => {
      const dropdownEl = dropdown as HTMLElement;
      const wrapper = dropdown.parentElement;

      if (wrapper) {
        const trigger = wrapper.querySelector('.custom-select-trigger') as HTMLElement;
        if (trigger) {
          const rect = trigger.getBoundingClientRect();
          dropdownEl.style.top = `${rect.bottom + 4}px`;
          dropdownEl.style.left = `${rect.left}px`;
          dropdownEl.style.width = `${rect.width}px`;
        }
      }
    });
  }

  ngOnInit(): void {
    // Initial load
    this.initializeFromRoute();

    // Subscribe to route changes to handle navigation between tabs
    this.router.events
      .pipe(
        filter(event => event instanceof NavigationEnd),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {
        this.handleRouteChange();
      });

    // Bundle: poll TimerService every second for the header timer
    this.headerTimerInterval = setInterval(() => {
      const running = this.timerService.isTimerRunning();
      this.headerTimerRunning.set(running);
      if (running) {
        const timer = this.timerService.getActiveTimer();
        if (timer) {
          const seconds = Math.floor((Date.now() - timer.startTime.getTime()) / 1000);
          this.headerTimerSeconds.set(seconds);
        }
      } else {
        this.headerTimerSeconds.set(0);
      }
    }, 1000);
  }

  /** hh:mm:ss, as in the bundle */
  formatTimerDisplay(totalSeconds: number): string {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }

  private initializeFromRoute(): void {
    const projectId = this.route.snapshot.paramMap.get('id');
    console.log('Initializing from route, projectId param:', projectId);
    console.log('Current URL:', this.router.url);

    if (projectId) {
      const id = parseInt(projectId, 10);
      console.log('Parsed project ID:', id);
      // Check if id is a valid number (not NaN)
      if (!isNaN(id) && id > 0) {
        const currentProjectId = this.projectId();
        console.log('Current project ID in state:', currentProjectId);

        // Only reload project if project ID changed or project not loaded
        if (currentProjectId !== id || !this.project()) {
          console.log('Loading project:', id);
          this.projectId.set(id);
          this.newTask.projectId = id; // Pre-select this project
          this.loadProject(id);
          this.loadProjectPermissions(id);
          this.loadTasks(id);
          // Users will be loaded on-demand when opening modals (task or member)
          this.loadTaskTypes(id);
          // Load todos if on todos tab
          if (this.activeToolTab() === 'todos') {
            this.loadTodos(id);
          }
          // Load analysis if on analysis tab
          if (this.activeToolTab() === 'analysis') {
            this.loadAnalysis(id);
          }
          // Load project roles if on roles tab
          if (this.activeToolTab() === 'roles') {
            this.loadProjectRoles();
          }
        } else {
          console.log('Project already loaded, skipping reload');
          // Load todos if on todos tab and project already loaded
          if (this.activeToolTab() === 'todos') {
            this.loadTodos(id);
          }
          // Load analysis if on analysis tab and project already loaded
          if (this.activeToolTab() === 'analysis') {
            this.loadAnalysis(id);
          }
          // Load project roles if on roles tab and project already loaded
          if (this.activeToolTab() === 'roles') {
            this.loadProjectRoles();
          }
          // Bundle reloads the project permissions here too
          this.loadProjectPermissions(id);
        }
      } else {
        console.error('Invalid project ID:', projectId, 'parsed as:', id);
      }
      // If same project already loaded, loading stays false (no spinner)
    } else {
      console.error('No project ID found in route params');
      console.log('Route params:', this.route.snapshot.params);
      console.log('Route URL:', this.route.snapshot.url);
    }

    // Update active tool tab from route
    this.updateActiveToolTab();
  }

  private handleRouteChange(): void {
    const projectId = this.route.snapshot.paramMap.get('id');
    if (projectId) {
      const id = parseInt(projectId, 10);
      // Check if id is a valid number (not NaN)
      if (!isNaN(id) && id > 0) {
        const currentProjectId = this.projectId();

        // Only reload if project ID changed
        if (currentProjectId !== id) {
          this.projectId.set(id);
          this.newTask.projectId = id;
          this.loadProject(id);
          this.loadTasks(id);
          this.loadProjectPermissions(id);
          // Users will be loaded on-demand when opening modals (task or member)
          this.loadTaskTypes(id);
        } else {
          // Same project, just update the active tab
          // Reload the member list when on the members tab (bundle)
          if (this.activeToolTab() === 'members') {
            this.loadProjectMembers(id);
          }
          // Load todos when switching to todos tab
          if (this.activeToolTab() === 'todos') {
            this.loadTodos(id);
          }
          // Load analysis when switching to analysis tab
          if (this.activeToolTab() === 'analysis') {
            this.loadAnalysis(id);
          }
          // Load project roles when switching to roles tab
          if (this.activeToolTab() === 'roles') {
            this.loadProjectRoles();
          }
          // Ensure loading is false since project is already loaded
          if (this.project()) {
            this.loading.set(false);
          }
        }
      }
    }
    // Always update active tab when route changes
    this.updateActiveToolTab();
  }

  private updateActiveToolTab(): void {
    // Get the current URL from router to ensure it's up to date
    const url = this.router.url;
    const urlSegments = url.split('/');
    const projectIndex = urlSegments.indexOf('projects');

    if (projectIndex !== -1 && urlSegments.length > projectIndex + 2) {
      // Check if there's a tool segment after the project ID
      const tool = urlSegments[projectIndex + 2].split('?')[0]; // Remove query params
      // The 7 tabs of the production bundle (chunk-K7MWICAL.js); Notes and Team were removed.
      if (['tasks', 'todos', 'calendar', 'members', 'roles', 'settings', 'analysis'].includes(tool)) {
        const projectId = this.projectId();
        // Bundle: no todos.view in this project -> back to the project's tasks.
        // KNOWN GAP (matches production bundle behavior, not a recovery bug): on first load this runs before
        // GET projects/:id/permissions has answered, so projectPermissions is still [] and a direct link or reload of
        // /projects/:id/todos always lands on the Tasks tab, even for users who may view todos.
        // Preserved to match production; flagged for a deliberate fix decision later.
        if (tool === 'todos' && projectId && !this.canViewTodos()) {
          this.router.navigate(['/projects', projectId], { replaceUrl: true });
          this.activeToolTab.set('tasks');
          return;
        }
        const previousTab = this.activeToolTab();
        this.activeToolTab.set(tool);

        // Load data for specific tabs
        if (tool === 'todos' && projectId && previousTab !== 'todos') {
          this.loadTodos(projectId);
        }
        if (tool === 'analysis' && projectId && previousTab !== 'analysis') {
          this.loadAnalysis(projectId);
        }
        if (tool === 'members' && projectId && previousTab !== 'members') {
          this.loadProjectMembers(projectId);
          if (this.projectRoles().length === 0) {
            this.loadProjectRoles();
          }
        }
        if (tool === 'roles' && projectId && previousTab !== 'roles') {
          this.loadProjectRoles();
        }
        // Bundle: entering Settings reloads the task types
        if (tool === 'settings' && projectId && previousTab !== 'settings') {
          this.loadTaskTypes(projectId);
        }
        return;
      }
    }

    // Default to tasks if no tool specified or if on base project route
    this.activeToolTab.set('tasks');
  }

  /**
   * Load the current user's permissions in this project. Matches the production bundle (chunk-K7MWICAL.js).
   */
  loadProjectPermissions(projectId: number): void {
    const workspaceId = this.workspaceStateService.activeWorkspaceId();
    this.projectService.getProjectPermissions(projectId, workspaceId).subscribe({
      next: (res) => {
        const permissions = Array.isArray(res) ? res : [];
        this.projectPermissions.set(permissions);
        const set = new Set(permissions);
        this.canMembersCreate.set(set.has('members.create'));
        this.canMembersEdit.set(set.has('members.edit'));
        this.canMembersDelete.set(set.has('members.delete'));
        this.canCreateTodo.set(set.has('todos.create'));
        this.canEditTodo.set(set.has('todos.edit'));
        this.canDeleteTodo.set(set.has('todos.delete'));
        this.canConvertTodosToTask.set(set.has('tasks.create'));
        // On the Todos tab without any todos.* permission: back to the project's tasks
        const anyTodoPermission = set.has('todos.view') || set.has('todos.create') || set.has('todos.edit') || set.has('todos.delete');
        if (this.activeToolTab() === 'todos' && !anyTodoPermission && projectId) {
          this.router.navigate(['/projects', projectId], { replaceUrl: true });
          this.activeToolTab.set('tasks');
        }
      },
      error: (err) => {
        console.error('Error loading project permissions:', err);
        this.projectPermissions.set([]);
        this.canCreateTodo.set(false);
        this.canEditTodo.set(false);
        this.canDeleteTodo.set(false);
        this.canConvertTodosToTask.set(false);
        this.canMembersCreate.set(false);
        this.canMembersEdit.set(false);
        this.canMembersDelete.set(false);
      }
    });
  }

  /**
   * Members list from GET projects/:id/members (bundle). Needs the project's members.view.
   * Not confirmed at runtime: on a reload or direct link to /projects/:id/members this may run before
   * GET projects/:id/permissions has answered, and then shows "No members added yet" until the tab is entered again.
   * The bundle has the same order of calls, so production would behave the same way.
   */
  loadProjectMembers(projectId: number): void {
    if (!this.canViewMembers()) {
      this.projectMembers.set([]);
      return;
    }
    this.loadingMembers.set(true);
    const workspaceId = this.workspaceStateService.activeWorkspaceId();
    this.projectService.getProjectMembers(projectId, workspaceId).subscribe({
      next: (members) => {
        this.projectMembers.set(Array.isArray(members) ? members : []);
        this.loadingMembers.set(false);
      },
      error: (err) => {
        console.error('Error loading project members:', err);
        this.projectMembers.set([]);
        this.loadingMembers.set(false);
      }
    });
  }

  hasProjectPermission(permission: string): boolean {
    return this.projectPermissions().includes(permission);
  }

  hasAnyProjectPermission(permissions: string[]): boolean {
    const current = this.projectPermissions();
    return permissions.some(p => current.includes(p));
  }

  canViewTasks(): boolean { return this.hasProjectPermission('tasks.view'); }
  canViewTodos(): boolean { return this.hasProjectPermission('todos.view'); }
  canViewMembers(): boolean { return this.hasProjectPermission('members.view'); }
  canViewRoles(): boolean { return this.hasProjectPermission('roles.view'); }
  canCreateRoles(): boolean { return this.hasProjectPermission('roles.create'); }
  canEditRoles(): boolean { return this.hasProjectPermission('roles.edit'); }
  canDeleteRoles(): boolean { return this.hasProjectPermission('roles.delete'); }
  canViewAnalysis(): boolean { return this.hasProjectPermission('reports.view'); }
  canViewSettings(): boolean { return this.hasProjectPermission('settings.view'); }

  /** True when the current user created this project (bundle: project.createdBy === user.id). Gates the danger zone. */
  isProjectOwner(): boolean {
    const user = this.authService.getCurrentUser();
    const project = this.project();
    if (!user || !project) {
      return false;
    }
    return project.createdBy === user.id;
  }

  loadProject(id: number, forceReload: boolean = false, silent: boolean = false): void {
    console.log('loadProject called with id:', id, 'forceReload:', forceReload, 'silent:', silent);

    // Don't reload if project is already loaded with the same ID (unless forced)
    const currentProject = this.project();
    if (currentProject && currentProject.id === id && !forceReload) {
      console.log('Project already loaded, skipping');
      return;
    }

    console.log('Fetching project from API...');
    if (!silent) {
      this.loading.set(true);
    }
    this.projectService.getById(id).subscribe({
      next: (project) => {
        console.log('Project API response received:', project);
        if (project) {
          console.log('Project loaded successfully:', project);
          console.log('Project members:', project.members);
          console.log('Members array length:', project.members?.length);
          this.project.set(project);
        } else {
          console.error('Project not found or invalid response - project is null/undefined');
          this.showToastNotification('Project not found', 'error');
        }
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error loading project:', err);
        console.error('Error status:', err.status);
        console.error('Error message:', err.message);
        console.error('Error details:', err.error);
        this.loading.set(false);
        this.showToastNotification(`Failed to load project: ${err.error?.message || err.message || 'Unknown error'}`, 'error');
        // Keep project as null to show error message
      }
    });
  }

  loadTasks(projectId: number): void {
    this.loadingTasks.set(true);
    this.taskService.getAll(projectId).subscribe({
      next: (projectTasks) => {
        this.tasks.set(projectTasks);
        // If project is not loaded but we have tasks with project info, use it as fallback
        if (!this.project() && projectTasks.length > 0 && projectTasks[0].project) {
          const taskProject = projectTasks[0].project as any;
          // Create a proper Project object from task's project data
          // The API might return a partial project object, so we provide defaults
          const project: Project = {
            id: taskProject.id,
            projectName: taskProject.projectName,
            description: taskProject.description,
            startDate: taskProject.startDate || new Date().toISOString(),
            endDate: taskProject.endDate,
            status: taskProject.status || 'Active',
            createdDate: taskProject.createdDate || new Date().toISOString()
          };
          this.project.set(project);
        }
        this.loadingTasks.set(false);
      },
      error: () => {
        this.loadingTasks.set(false);
      }
    });
  }

  setActiveToolTab(tab: string): void {
    this.activeToolTab.set(tab);
    // Get projectId from state or route params
    let projectId = this.projectId();
    if (!projectId) {
      const routeProjectId = this.route.snapshot.paramMap.get('id');
      if (routeProjectId) {
        const id = parseInt(routeProjectId, 10);
        if (!isNaN(id) && id > 0) {
          projectId = id;
          this.projectId.set(id);
        }
      }
    }
    
    // Navigate to the correct route
    if (projectId) {
      if (tab === 'tasks') {
        this.router.navigate(['/projects', projectId]);
      } else {
        this.router.navigate(['/projects', projectId, tab]);
      }
    } else {
      console.error('Cannot navigate: projectId is null');
      return;
    }
    
    // Reload the project (forced, without the page spinner) when switching to the members tab, as in the bundle
    if (tab === 'members' && projectId) {
      this.loadProject(projectId, true, true);
    }
    // Load todos when switching to todos tab
    if (tab === 'todos' && projectId) {
      this.loadTodos(projectId);
    }
    // Load analysis when switching to analysis tab
    if (tab === 'analysis' && projectId) {
      this.loadAnalysis(projectId);
    }
    // Load project roles when switching to roles tab
    if (tab === 'roles' && projectId) {
      this.loadProjectRoles();
    }
  }

  getUserInitials(userName?: string): string {
    if (!userName) return 'ME';

    const names = userName.split(' ');
    if (names.length >= 2) {
      return (names[0][0] + names[names.length - 1][0]).toUpperCase();
    }
    return userName.substring(0, 2).toUpperCase();
  }

  getStatusBadgeClass(status: string): string {
    const statusMap: { [key: string]: string } = {
      'Backlog': 'status-backlog',
      'To Do': 'status-todo',
      'In Progress': 'status-progress',
      'In Review': 'status-review',
      'Testing': 'status-testing',
      'Done': 'status-done',
      'Blocked': 'status-blocked',
      'Scheduled': 'status-scheduled',
      'Completed': 'status-completed',
      'Active': 'badge-success',
      'Archived': 'badge-secondary'
    };
    return statusMap[status] || 'status-new';
  }

  getStatusEmoji(status: string): string {
    const statusOption = this.statusOptions.find(opt => opt.value === status);
    return statusOption ? statusOption.emoji : '??';
  }

  getTypeBadgeClass(type: string): string {
    const typeMap: { [key: string]: string } = {
      'Operational': 'type-operational',
      'Bug': 'type-bug',
      'Feature': 'type-feature'
    };
    return typeMap[type] || 'type-operational';
  }

  formatDate(date: string | null): string {
    if (!date) return '?';
    return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  formatTime(hours: number | null): string {
    if (!hours && hours !== 0) return '0 min 0 sec';

    const isNegative = hours < 0;
    const absHours = Math.abs(hours);
    
    // Convert hours to total seconds
    const totalSeconds = Math.floor(absHours * 3600);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const sign = isNegative ? '-' : '';

    if (minutes === 0 && seconds === 0) {
      return '0 min 0 sec';
    } else if (minutes === 0) {
      return `${sign}${seconds} ${seconds === 1 ? 'sec' : 'sec'}`;
    } else if (seconds === 0) {
      return `${sign}${minutes} ${minutes === 1 ? 'min' : 'min'}`;
    } else {
      return `${sign}${minutes} min ${seconds} sec`;
    }
  }

  formatTimeDifference(hours: number | null): string {
    if (!hours && hours !== 0) return '0 min 0 sec';

    const isNegative = hours < 0;
    const absHours = Math.abs(hours);
    
    // Convert hours to total seconds
    const totalSeconds = Math.floor(absHours * 3600);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    if (minutes === 0 && seconds === 0) {
      return '0 min 0 sec';
    }

    const timeStr = minutes > 0 && seconds > 0 
      ? `${minutes} min ${seconds} sec`
      : minutes > 0 
        ? `${minutes} min`
        : `${seconds} sec`;

    // Make it clear: negative means under (faster), positive means over (slower)
    if (isNegative) {
      return `${timeStr} under`;
    } else {
      return `${timeStr} over`;
    }
  }

  openTaskDetail(taskId: number): void {
    this.selectedTaskId.set(taskId);
    this.showTaskPanel.set(true);
  }

  closeTaskPanel(): void {
    this.showTaskPanel.set(false);
    this.selectedTaskId.set(null);
  }

  onTaskUpdated(updatedTask: Task): void {
    // Reload tasks to refresh the table/kanban view
    const currentProjectId = this.projectId();
    if (currentProjectId) {
      this.loadTasks(currentProjectId);
    }

    // Also refresh calendar if it's visible
    if (this.taskCalendar) {
      this.taskCalendar.refreshCalendar();
    }
  }

  // Removed loadProjects() - not needed on project detail page
  // Projects list is only needed in task modal, but we're already on a specific project
  // If needed in the future, can be loaded lazily when task modal opens

  loadUsers(): void {
    this.userService.getAllUsers().subscribe({
      next: (users) => {
        console.log('Users loaded successfully:', users);
        this.users.set(users || []);
      },
      error: (err) => {
        console.error('Error loading users:', err);
        // Set empty array to prevent template errors
        this.users.set([]);
        // Show toast notification
        this.showToastNotification('Failed to load users. Please check your permissions.', 'error');
      }
    });
  }

  openCreateModal(): void {
    // Check if we're on members tab
    if (this.activeToolTab() === 'members') {
      this.openMemberModal();
      return;
    }

    this.isEditMode.set(false);
    this.editingTaskId.set(null);
    this.resetNewTask();
    this.showCreateModal.set(true);
    this.hasUnsavedChanges = false;

    // Ensure users are loaded before opening modal
    if (this.users().length === 0) {
      this.loadUsers();
    }
    // Bundle: reload the project's task types every time the create modal opens
    if (this.projectId()) {
      this.loadTaskTypes(this.projectId()!);
    }

    // Capture initial state after a short delay to allow form to initialize
    setTimeout(() => {
      this.captureFormState();
    }, 100);

    // Focus on task name input after modal opens
    setTimeout(() => {
      if (this.taskNameInput) {
        this.taskNameInput.nativeElement.focus();
      }
    }, 0);
  }

  openMemberModal(): void {
    this.showMemberModal.set(true);
    this.newMember = {};

    // Load users and project roles if not already loaded
    if (this.users().length === 0) {
      this.loadUsers();
    }
    if (this.projectRoles().length === 0) {
      this.loadProjectRoles();
    }
  }

  closeMemberModal(): void {
    this.showMemberModal.set(false);
    this.newMember = {};
  }

  // Change member role, as in the production bundle (chunk-K7MWICAL.js)
  openChangeMemberRoleModal(member: any): void {
    this.changingMember.set(member);
    this.changingMemberRoleId = member?.projectRole?.id ?? null;
    if (this.projectRoles().length === 0) {
      this.loadProjectRoles();
    }
    this.showChangeMemberRoleModal.set(true);
  }

  closeChangeMemberRoleModal(): void {
    this.showChangeMemberRoleModal.set(false);
    this.changingMember.set(null);
    this.changingMemberRoleId = null;
  }

  confirmChangeMemberRole(): void {
    const member = this.changingMember();
    const roleId = this.changingMemberRoleId;
    if (!member || !roleId) {
      return;
    }
    this.changeMemberRole(member, Number(roleId));
    this.closeChangeMemberRoleModal();
  }

  changeMemberRole(member: any, projectRoleId: number): void {
    const projectId = this.projectId();
    if (!projectId) {
      this.showToastNotification('Project ID is missing', 'error');
      return;
    }
    const roleId = Number(projectRoleId);
    if (!Number.isFinite(roleId)) {
      this.showToastNotification('Invalid role selected', 'error');
      return;
    }
    // Same role: nothing to do
    if (member?.projectRole?.id === roleId) {
      return;
    }
    const userId = member?.user?.id;
    if (!userId) {
      return;
    }
    this.projectService.updateMemberRole(projectId, userId, roleId).subscribe({
      next: () => {
        this.showToastNotification('Member role updated successfully!', 'success');
        this.loadProjectMembers(projectId);
      },
      error: (err) => {
        console.error('Error updating member role:', err);
        const errorMessage = err.error?.message || err.error?.error || 'Failed to update member role. Please try again.';
        this.showToastNotification(errorMessage, 'error');
        this.loadProjectMembers(projectId);
      }
    });
  }

  openInvitationModal(): void {
    if (!this.canMembersCreate()) {
      this.showToastNotification('No access: you do not have permission to invite members to this project.', 'error');
      return;
    }
    this.showInvitationModal.set(true);
    this.newInvitation = {};

    // Load project roles if not already loaded
    if (this.projectRoles().length === 0) {
      this.loadProjectRoles();
    }

    // Email suggestions for the datalist on the email input (bundle)
    const projectId = this.projectId();
    if (projectId) {
      this.projectService.getInvitationEmailSuggestions(projectId).subscribe({
        next: (emails) => {
          this.invitationEmailSuggestions.set(emails || []);
        },
        error: (err) => {
          console.error('Error loading invitation email suggestions:', err);
          this.invitationEmailSuggestions.set([]);
        }
      });
    } else {
      this.invitationEmailSuggestions.set([]);
    }
  }

  closeInvitationModal(): void {
    this.showInvitationModal.set(false);
    this.newInvitation = {};
  }

  sendInvitation(): void {
    if (!this.canMembersCreate()) {
      this.showToastNotification('No access: you do not have permission to invite members to this project.', 'error');
      return;
    }
    if (!this.newInvitation.email || !this.newInvitation.projectRoleId) {
      this.showToastNotification('Please enter email and select a project role', 'error');
      return;
    }

    const projectId = this.projectId();
    if (!projectId) {
      this.showToastNotification('Project ID is missing', 'error');
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(this.newInvitation.email)) {
      this.showToastNotification('Please enter a valid email address', 'error');
      return;
    }

    this.projectService.createInvitation(projectId, this.newInvitation.email, this.newInvitation.projectRoleId).subscribe({
      next: () => {
        this.showToastNotification('Invitation sent successfully!', 'success');
        this.closeInvitationModal();
        this.loadInvitations(); // Refresh invitations list
      },
      error: (err) => {
        console.error('Error sending invitation:', err);
        const errorMessage = err.error?.message || err.error?.error || 'Failed to send invitation. Please try again.';
        this.showToastNotification(errorMessage, 'error');
      }
    });
  }

  loadInvitations(): void {
    const projectId = this.projectId();
    if (!projectId) return;

    this.projectService.getInvitations(projectId).subscribe({
      next: (invitations) => {
        this.invitations.set(invitations || []);
      },
      error: (err) => {
        console.error('Error loading invitations:', err);
        this.invitations.set([]);
      }
    });
  }

  cancelInvitation(invitationId: number): void {
    if (!confirm('Are you sure you want to cancel this invitation?')) {
      return;
    }

    this.projectService.cancelInvitation(invitationId).subscribe({
      next: () => {
        this.showToastNotification('Invitation cancelled successfully', 'success');
        this.loadInvitations();
      },
      error: (err) => {
        console.error('Error cancelling invitation:', err);
        const errorMessage = err.error?.message || err.error?.error || 'Failed to cancel invitation. Please try again.';
        this.showToastNotification(errorMessage, 'error');
      }
    });
  }

  toggleInvitationList(): void {
    this.showInvitationList.set(!this.showInvitationList());
    if (this.showInvitationList()) {
      this.loadInvitations();
    }
  }

  loadProjectRoles(): void {
    // Bundle (chunk-K7MWICAL.js): only with a project id, with the loadingProjectRoles spinner
    const projectId = this.projectId();
    if (!projectId) {
      return;
    }
    this.loadingProjectRoles.set(true);
    this.projectService.getProjectRoles(projectId).subscribe({
      next: (roles) => {
        this.projectRoles.set(roles || []);
        this.loadingProjectRoles.set(false);
      },
      error: (err) => {
        console.error('Error loading project roles:', err);
        this.projectRoles.set([]);
        this.loadingProjectRoles.set(false);
        this.showToastNotification('Failed to load project roles', 'error');
      }
    });
  }

  openRoleModal(): void {
    this.showRoleModal.set(true);
    this.showEditRoleModal.set(false);
    this.editingRoleId.set(null);
    this.roleName = '';
    this.roleDescription = '';
    this.roleDisplayOrder = null;
  }

  openEditRoleModal(role: any): void {
    this.showRoleModal.set(true);
    this.showEditRoleModal.set(true);
    this.editingRoleId.set(role.id);
    this.roleName = role.name;
    this.roleDescription = role.description || '';
    this.roleDisplayOrder = role.displayOrder || null;
  }

  closeRoleModal(): void {
    this.showRoleModal.set(false);
    this.showEditRoleModal.set(false);
    this.editingRoleId.set(null);
    this.roleName = '';
    this.roleDescription = '';
    this.roleDisplayOrder = null;
  }

  saveRole(): void {
    if (!this.roleName || this.roleName.trim() === '') {
      this.showToastNotification('Role name is required', 'error');
      return;
    }

    // As in the production bundle (chunk-K7MWICAL.js): no project id -> nothing happens; the project's
    // roles.edit / roles.create is checked before the call; a 403 gets its own "No access" text.
    const projectId = this.projectId();
    if (!projectId) {
      return;
    }

    if (this.showEditRoleModal() && this.editingRoleId()) {
      if (!this.canEditRoles()) {
        this.showToastNotification('You do not have permission to edit roles', 'error');
        return;
      }
      // Update existing role
      this.projectService.updateProjectRole(
        this.editingRoleId()!,
        projectId,
        this.roleName.trim(),
        this.roleDescription.trim() || undefined,
        this.roleDisplayOrder || undefined
      ).subscribe({
        next: () => {
          this.showToastNotification('Role updated successfully!', 'success');
          this.closeRoleModal();
          this.loadProjectRoles();
        },
        error: (err) => {
          console.error('Error updating role:', err);
          const serverMessage = err?.error?.message || err?.error?.error || err?.message;
          const errorMessage = err?.status === 403
            ? 'No access: you do not have permission to edit roles in this project.'
            : serverMessage || 'Failed to update role. Please try again.';
          this.showToastNotification(errorMessage, 'error');
        }
      });
    } else {
      if (!this.canCreateRoles()) {
        this.showToastNotification('You do not have permission to create roles', 'error');
        return;
      }
      // Create new role
      this.projectService.createProjectRole(
        projectId,
        this.roleName.trim(),
        this.roleDescription.trim() || undefined,
        this.roleDisplayOrder || undefined
      ).subscribe({
        next: () => {
          this.showToastNotification('Role created successfully!', 'success');
          this.closeRoleModal();
          this.loadProjectRoles();
        },
        error: (err) => {
          console.error('Error creating role:', err);
          const serverMessage = err?.error?.message || err?.error?.error || err?.message;
          const errorMessage = err?.status === 403
            ? 'No access: you do not have permission to create roles in this project.'
            : serverMessage || 'Failed to create role. Please try again.';
          this.showToastNotification(errorMessage, 'error');
        }
      });
    }
  }

  deleteProjectRole(roleId: number, roleName: string): void {
    // Bundle: permission check first, then the confirm
    if (!this.canDeleteRoles()) {
      this.showToastNotification('You do not have permission to delete roles', 'error');
      return;
    }
    if (!confirm(`Are you sure you want to delete the role "${roleName}"? This action cannot be undone.`)) {
      return;
    }

    const projectId = this.projectId();
    if (!projectId) {
      return;
    }
    this.projectService.deleteProjectRole(roleId, projectId).subscribe({
      next: () => {
        this.showToastNotification('Role deleted successfully!', 'success');
        this.loadProjectRoles();
      },
      error: (err) => {
        console.error('Error deleting role:', err);
        const serverMessage = err?.error?.message || err?.error?.error || err?.message;
        const errorMessage = err?.status === 403
          ? 'No access: you do not have permission to delete roles in this project.'
          : serverMessage || 'Failed to delete role. Please try again.';
        this.showToastNotification(errorMessage, 'error');
      }
    });
  }

  openProjectRolePermissionsModal(roleId: number): void {
    this.currentProjectRoleId.set(roleId);
    this.showProjectRolePermissionsModal.set(true);
    this.loadPermissions();
    this.loadProjectRolePermissions(roleId);
  }

  closeProjectRolePermissionsModal(): void {
    this.showProjectRolePermissionsModal.set(false);
    this.currentProjectRoleId.set(null);
    this.selectedProjectRolePermissionIds.set([]);
  }

  loadPermissions(): void {
    this.projectService.getAvailablePermissions().subscribe({
      next: (permissions: Permission[]) => {
        // Categories of the production bundle (chunk-K7MWICAL.js). Members keeps only members.view/create/edit/delete,
        // Reports only reports.view; Tasks, Todos, Roles and Settings keep everything.
        const projectRelatedCategories = ['Members', 'Tasks', 'Todos', 'Reports', 'Roles', 'Settings'];
        const filteredPermissions = permissions.filter(p => {
          if (!projectRelatedCategories.includes(p.category)) {
            return false;
          }
          if (p.category === 'Members') {
            return ['members.view', 'members.create', 'members.edit', 'members.delete'].includes(p.code);
          }
          if (p.category === 'Reports') {
            return p.code === 'reports.view';
          }
          return true;
        });
        
        this.permissions.set(filteredPermissions);
        this.groupPermissionsByCategory(filteredPermissions);
      },
      error: (err: any) => {
        console.error('Error loading permissions:', err);
        this.showToastNotification('Failed to load permissions', 'error');
      }
    });
  }

  loadProjectRolePermissions(roleId: number): void {
    // Bundle: only with a project id
    const projectId = this.projectId();
    if (!projectId) {
      return;
    }
    this.projectService.getProjectRolePermissions(roleId, projectId).subscribe({
      next: (permissions: Permission[]) => {
        const permissionIds = permissions.map((p: Permission) => p.id);
        this.selectedProjectRolePermissionIds.set(permissionIds);
      },
      error: (err: any) => {
        console.error('Error loading project role permissions:', err);
        // If role has no permissions, that's okay - just set empty array
        this.selectedProjectRolePermissionIds.set([]);
      }
    });
  }

  groupPermissionsByCategory(permissions: Permission[]): void {
    const grouped: { [category: string]: Permission[] } = {};
    const actionsSet = new Set<string>();
    // Bundle (chunk-K7MWICAL.js): these action columns are not shown
    const hiddenActions = new Set(['Manage', 'Assign', 'Review']);

    permissions.forEach(permission => {
      if (!grouped[permission.category]) {
        grouped[permission.category] = [];
      }
      grouped[permission.category].push(permission);

      // Extract action name and add to set
      const actionName = this.getPermissionActionName(permission.name, permission.category, permission.code);
      if (actionName && !hiddenActions.has(actionName)) {
        actionsSet.add(actionName);
      }
    });

    this.groupedPermissions.set(grouped);
    this.permissionCategories.set(Object.keys(grouped).sort());

    // Sort actions in the bundle's order, then others alphabetically
    const priorityActions = ['Create', 'Edit', 'Delete', 'View', 'Export'];
    const sortedActions = Array.from(actionsSet).sort((a, b) => {
      const aIndex = priorityActions.indexOf(a);
      const bIndex = priorityActions.indexOf(b);
      if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
      if (aIndex !== -1) return -1;
      if (bIndex !== -1) return 1;
      return a.localeCompare(b);
    });
    this.uniqueActions.set(sortedActions);
  }

  isProjectRolePermissionSelected(permissionId: number): boolean {
    return this.selectedProjectRolePermissionIds().includes(permissionId);
  }

  toggleProjectRolePermission(permissionId: number): void {
    const current = this.selectedProjectRolePermissionIds();
    if (current.includes(permissionId)) {
      this.selectedProjectRolePermissionIds.set(current.filter(id => id !== permissionId));
    } else {
      this.selectedProjectRolePermissionIds.set([...current, permissionId]);
    }
  }

  getPermissionActionName(permissionName: string, category: string, permissionCode?: string): string {
    // First, try to extract action from permission code (e.g., "time.create" -> "create")
    if (permissionCode) {
      const parts = permissionCode.split('.');
      if (parts.length > 1) {
        const action = parts[parts.length - 1]; // Get the last part (the action)
        // Capitalize first letter
        return action.charAt(0).toUpperCase() + action.slice(1);
      }
    }
    
    // Fallback: Extract action from permission name by looking for common action words
    const commonActions = ['Create', 'Edit', 'Delete', 'View', 'Manage', 'Assign', 'Export', 'Review'];
    for (const action of commonActions) {
      if (permissionName.toLowerCase().startsWith(action.toLowerCase())) {
        return action;
      }
    }
    
    // If no common action found, try to remove category name
    const categoryLower = category.toLowerCase();
    const nameLower = permissionName.toLowerCase();
    
    if (nameLower.includes(categoryLower)) {
      // Remove category name and trim
      const result = permissionName.replace(new RegExp(categoryLower, 'gi'), '').trim();
      // Also try to remove common suffixes like "Logs", "Entries", etc.
      return result.replace(/\s+(Logs|Entries|Items|Records)$/i, '').trim();
    }
    
    // If category not found in name, return as is
    return permissionName;
  }

  getPermissionByCategoryAndAction(category: string, action: string): Permission | undefined {
    const categoryPermissions = this.groupedPermissions()[category] || [];
    return categoryPermissions.find(p => {
      const actionName = this.getPermissionActionName(p.name, category, p.code);
      return actionName === action;
    });
  }

  hasPermissionForAction(category: string, action: string): boolean {
    return this.getPermissionByCategoryAndAction(category, action) !== undefined;
  }

  saveProjectRolePermissions(): void {
    const roleId = this.currentProjectRoleId();
    if (!roleId) return;

    this.projectService.assignProjectRolePermissions(roleId, this.projectId()!, this.selectedProjectRolePermissionIds()).subscribe({
      next: () => {
        this.showToastNotification('Permissions updated successfully!', 'success');
        this.closeProjectRolePermissionsModal();
        this.loadProjectRoles();
      },
      error: (err: any) => {
        console.error('Error updating permissions:', err);
        const errorMessage = err.error?.message || err.error?.error || 'Failed to update permissions. Please try again.';
        this.showToastNotification(errorMessage, 'error');
      }
    });
  }

  addMember(): void {
    if (!this.newMember.userId || !this.newMember.projectRoleId) {
      this.showToastNotification('Please select both a user and a role', 'error');
      return;
    }

    const projectId = this.projectId();
    if (!projectId) {
      this.showToastNotification('Project ID is missing', 'error');
      return;
    }

    this.projectService.addMember(projectId, this.newMember.userId, this.newMember.projectRoleId).subscribe({
      next: () => {
        this.showToastNotification('Member added successfully!', 'success');
        this.closeMemberModal();
        this.loadProjectMembers(projectId);
      },
      error: (err) => {
        console.error('Error adding member:', err);
        const errorMessage = err.error?.message || err.error?.error || 'Failed to add member. Please try again.';
        this.showToastNotification(errorMessage, 'error');
      }
    });
  }

  removeMember(memberId: number, userId: number): void {
    if (!confirm('Are you sure you want to remove this member from the project?')) {
      return;
    }

    const projectId = this.projectId();
    if (!projectId) {
      this.showToastNotification('Project ID is missing', 'error');
      return;
    }

    this.projectService.removeMember(projectId, userId).subscribe({
      next: () => {
        this.showToastNotification('Member removed successfully!', 'success');
        this.loadProjectMembers(projectId);
      },
      error: (err) => {
        console.error('Error removing member:', err);
        const errorMessage = err.error?.message || err.error?.error || 'Failed to remove member. Please try again.';
        this.showToastNotification(errorMessage, 'error');
      }
    });
  }

  openEditModal(taskId: number): void {
    this.isEditMode.set(true);
    this.editingTaskId.set(taskId);
    this.resetNewTask(); // Reset first to clear any previous data
    this.loadTaskForEdit(taskId);
    this.showCreateModal.set(true);
    this.hasUnsavedChanges = false;

    // Capture initial state after loading task data
    setTimeout(() => {
      this.captureFormState();
    }, 200);

    // Focus on task name input after modal opens
    setTimeout(() => {
      if (this.taskNameInput) {
        this.taskNameInput.nativeElement.focus();
      }
    }, 100); // Slightly longer delay for edit mode since we're loading data
  }

  closeCreateModal(skipUnsavedCheck: boolean = false): void {
    // Check for unsaved changes only if not skipping
    if (!skipUnsavedCheck && this.hasFormChanged()) {
      this.showUnsavedChangesModal.set(true);
      return;
    }

    this.confirmCloseModal();
  }

  confirmCloseModal(): void {
    this.showCreateModal.set(false);
    this.showUnsavedChangesModal.set(false);
    this.isEditMode.set(false);
    this.editingTaskId.set(null);
    this.clearValidationErrors();
    this.resetNewTask();
    this.hasUnsavedChanges = false;
  }

  cancelCloseModal(): void {
    this.showUnsavedChangesModal.set(false);
  }

  clearValidationErrors(): void {
    this.validationErrors = {
      taskTitle: false,
      taskType: false,
      status: false,
      assignedTo: false,
      estimatedHours: false,
      dueDate: false,
      priority: false,
      startDate: false
    };
  }

  loadTaskForEdit(taskId: number): void {
    this.taskService.getById(taskId).subscribe({
      next: (task) => {
        this.newTask = {
          taskTitle: task.taskTitle,
          taskDescription: task.taskDescription,
          taskType: task.taskType,
          priority: task.priority,
          status: task.status,
          assignedTo: task.assignedTo,
          projectId: task.projectId,
          dueDate: task.dueDate,
          startDate: task.startDate,
          estimatedHours: task.estimatedHours,
          createdDate: task.createdDate
        };

        // Load subtasks if they exist - only copy the fields we need
        this.subtasks = task.subtasks ? task.subtasks.map(s => ({
          name: s.name,
          isCompleted: s.isCompleted
        })) : [];

        // Load existing attachments
        this.loadExistingAttachments(taskId);
      },
      error: (err) => {
        console.error('Error loading task for edit:', err);
        this.showToastNotification('Failed to load task details', 'error');
      }
    });
  }

  loadExistingAttachments(taskId: number): void {
    this.attachmentService.getTaskAttachments(taskId).subscribe({
      next: (attachments) => {
        this.existingAttachments.set(attachments);
      },
      error: (err) => {
        console.error('Error loading attachments:', err);
        this.existingAttachments.set([]);
      }
    });
  }

  resetNewTask(): void {
    const today = new Date().toISOString().split('T')[0]; // Format: YYYY-MM-DD
    this.newTask = {
      taskTitle: '',
      taskDescription: '',
      taskType: 'Feature',
      priority: 'None',
      status: 'Scheduled',
      projectId: this.projectId() || undefined,
      startDate: today
    };
    this.subtasks = [];
    this.selectedFiles = [];
    this.existingAttachments.set([]);
  }

  getFormattedDueDate(): string {
    if (!this.newTask.dueDate) {
      return 'No due date';
    }

    const dueDate = new Date(this.newTask.dueDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    dueDate.setHours(0, 0, 0, 0);

    const diffTime = dueDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return 'Today';
    } else if (diffDays === 1) {
      return 'Tomorrow';
    } else if (diffDays === -1) {
      return 'Yesterday';
    } else if (diffDays > 0 && diffDays <= 7) {
      return dueDate.toLocaleDateString('en-US', { weekday: 'long' });
    } else if (diffDays < 0) {
      return `Overdue (${dueDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })})`;
    } else {
      return dueDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
  }

  openDueDatePicker(): void {
    // Trigger the hidden date input
    const input = document.getElementById('dueDateInput') as HTMLInputElement;
    if (input) {
      input.showPicker();
    }
  }

  clearDueDate(): void {
    this.newTask.dueDate = undefined;
  }

  togglePriorityDropdown(): void {
    const newState = !this.showPriorityDropdown();
    this.closeAllDropdowns();
    this.showPriorityDropdown.set(newState);

    if (newState) {
      setTimeout(() => this.positionDropdown(), 0);
    }
  }

  selectPriority(priority: string): void {
    this.newTask.priority = priority;
    this.showPriorityDropdown.set(false);
  }

  getSelectedPriorityOption() {
    return this.priorityOptions.find(opt => opt.value === this.newTask.priority) || this.priorityOptions[0];
  }

  createTask(): void {
    // Clear previous validation errors
    this.clearValidationErrors();

    // Validation
    let hasErrors = false;

    if (!this.newTask.taskTitle || this.newTask.taskTitle.trim() === '') {
      this.validationErrors.taskTitle = true;
      hasErrors = true;
    }

    if (!this.newTask.taskType) {
      this.validationErrors.taskType = true;
      hasErrors = true;
    }

    if (!this.newTask.status) {
      this.validationErrors.status = true;
      hasErrors = true;
    }

    if (!this.newTask.assignedTo) {
      this.validationErrors.assignedTo = true;
      hasErrors = true;
    }

    if (!this.newTask.estimatedHours) {
      this.validationErrors.estimatedHours = true;
      hasErrors = true;
    }

    if (!this.newTask.dueDate) {
      this.validationErrors.dueDate = true;
      hasErrors = true;
    }

    if (!this.newTask.priority) {
      this.validationErrors.priority = true;
      hasErrors = true;
    }

    if (!this.newTask.startDate) {
      this.validationErrors.startDate = true;
      hasErrors = true;
    }

    if (hasErrors) {
      this.showToastNotification('Please fill all required fields', 'error');
      return;
    }

    if (this.isEditMode() && this.editingTaskId()) {
      // Update existing task - don't send projectId
      const updateData: any = {
        taskTitle: this.newTask.taskTitle,
        taskDescription: this.newTask.taskDescription,
        taskType: this.newTask.taskType,
        priority: this.newTask.priority,
        status: this.newTask.status,
        assignedTo: Number(this.newTask.assignedTo),
      };

      // Only add optional fields if they have values
      if (this.newTask.dueDate) {
        updateData.dueDate = this.newTask.dueDate;
      }

      if (this.newTask.startDate) {
        // Convert date string to ISO DateTime
        updateData.startDate = new Date(this.newTask.startDate).toISOString();
      }

      if (this.newTask.estimatedHours !== undefined && this.newTask.estimatedHours !== null) {
        updateData.estimatedHours = this.newTask.estimatedHours;
      }

      // Only add subtasks if there are any with valid names
      const validSubtasks = this.subtasks.filter(s => s.name.trim() !== '');
      if (validSubtasks.length > 0) {
        updateData.subtasks = validSubtasks.map(s => ({
          name: s.name,
          isCompleted: s.isCompleted || false
        }));
      } else {
        // Send empty array to clear subtasks
        updateData.subtasks = [];
      }

      this.taskService.update(this.editingTaskId()!, updateData).subscribe({
        next: () => {
          // Upload new attachments if any were added
          if (this.selectedFiles.length > 0) {
            this.uploadAttachments(this.editingTaskId()!);
          } else {
            if (this.projectId()) {
              this.loadTasks(this.projectId()!);
            }
            // Refresh calendar if it's active
            if (this.taskCalendar) {
              this.taskCalendar.refreshCalendar();
            }
            this.showToastNotification('Task updated successfully!', 'success');
            this.closeCreateModal(true);
          }
        },
        error: (err) => {
          console.error('Error updating task:', err);
          console.error('Error details:', JSON.stringify(err.error, null, 2));
          console.error('Update data sent:', JSON.stringify(updateData, null, 2));
          const errorMessage = err.error?.message || err.error?.error || 'Failed to update task. Please try again.';
          this.showToastNotification(errorMessage, 'error');
        }
      });
    } else {
      // Create new task - include projectId
      const createData: any = {
        projectId: this.projectId() ? Number(this.projectId()) : Number(this.newTask.projectId),
        taskTitle: this.newTask.taskTitle,
        taskDescription: this.newTask.taskDescription,
        taskType: this.newTask.taskType,
        priority: this.newTask.priority,
        status: this.newTask.status,
        assignedTo: Number(this.newTask.assignedTo),
      };

      // Only add optional fields if they have values
      if (this.newTask.dueDate) {
        createData.dueDate = this.newTask.dueDate;
      }

      if (this.newTask.startDate) {
        // Convert date string to ISO DateTime
        createData.startDate = new Date(this.newTask.startDate).toISOString();
      }

      if (this.newTask.estimatedHours !== undefined && this.newTask.estimatedHours !== null) {
        createData.estimatedHours = this.newTask.estimatedHours;
      }

      // Only add subtasks if there are any with valid names
      const validSubtasks = this.subtasks.filter(s => s.name.trim() !== '');
      if (validSubtasks.length > 0) {
        createData.subtasks = validSubtasks.map(s => ({
          name: s.name,
          isCompleted: s.isCompleted || false
        }));
      }

      // Add recurrence data if a repeat option is selected
      if (this.selectedRepeat) {
        createData.isRecurring = true;
        createData.recurrenceType = this.selectedRepeat;

        if (this.selectedRepeat === 'custom') {
          createData.recurrenceConfig = JSON.stringify(this.customRepeatData);
        }
      }

      this.taskService.create(createData as Task).subscribe({
        next: (createdTask) => {
          console.log('Task created successfully, received response:', createdTask);
          console.log('Created task ID:', createdTask?.id);
          
          if (!createdTask || !createdTask.id) {
            console.error('Invalid response: task ID is missing');
            this.showToastNotification('Task created but invalid response received', 'error');
            return;
          }
          
          // Upload attachments if any
          if (this.selectedFiles.length > 0) {
            this.uploadAttachments(createdTask.id);
          } else {
            if (this.projectId()) {
              this.loadTasks(this.projectId()!);
            }
            // Refresh calendar if it's active
            if (this.taskCalendar) {
              this.taskCalendar.refreshCalendar();
            }
            this.showToastNotification('Task created successfully!', 'success');
            this.closeCreateModal(true);
          }
        },
        error: (err) => {
          console.error('Error creating task:', err);
          console.error('Error status:', err.status);
          console.error('Error statusText:', err.statusText);
          console.error('Error details:', JSON.stringify(err.error, null, 2));
          console.error('Error message:', err.message);
          console.error('Create data sent:', JSON.stringify(createData, null, 2));
          const errorMessage = err.error?.message || err.error?.error || err.message || 'Failed to create task. Please try again.';
          this.showToastNotification(errorMessage, 'error');
        }
      });
    }
  }

  uploadAttachments(taskId: number): void {
    this.uploadingFiles.set(true);
    let uploadedCount = 0;
    let failedCount = 0;

    this.selectedFiles.forEach((file, index) => {
      this.attachmentService.uploadAttachment(taskId, file).subscribe({
        next: () => {
          uploadedCount++;
          this.checkUploadComplete(uploadedCount, failedCount);
        },
        error: (err) => {
          console.error('Error uploading file:', err);
          failedCount++;
          this.checkUploadComplete(uploadedCount, failedCount);
        }
      });
    });
  }

  checkUploadComplete(uploadedCount: number, failedCount: number): void {
    if (uploadedCount + failedCount === this.selectedFiles.length) {
      this.uploadingFiles.set(false);
      if (this.projectId()) {
        this.loadTasks(this.projectId()!);
      }
      // Refresh calendar if it's active
      if (this.taskCalendar) {
        this.taskCalendar.refreshCalendar();
      }

      if (failedCount === 0) {
        this.showToastNotification('Task created with attachments!', 'success');
      } else {
        this.showToastNotification(
          `Task created! ${uploadedCount} file(s) uploaded, ${failedCount} failed.`,
          'warning'
        );
      }
      this.closeCreateModal(true);
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      // Add new files to the existing array
      for (let i = 0; i < input.files.length; i++) {
        const file = input.files[i];
        // Check if file already exists in selection
        const exists = this.selectedFiles.some(f =>
          f.name === file.name && f.size === file.size
        );
        if (!exists) {
          this.selectedFiles.push(file);
        }
      }
      // Reset input value to allow selecting the same file again
      input.value = '';
    }
  }

  removeSelectedFile(index: number): void {
    this.selectedFiles.splice(index, 1);
  }

  openFileDialog(): void {
    this.fileInput?.nativeElement.click();
  }

  formatFileSize(bytes: number): string {
    return this.attachmentService.formatFileSize(bytes);
  }

  getFileIcon(file: File): string {
    return this.attachmentService.getFileIcon(file.type);
  }

  getAttachmentIcon(mimeType: string): string {
    return this.attachmentService.getFileIcon(mimeType);
  }

  isImageFile(mimeType: string): boolean {
    return mimeType.startsWith('image/');
  }

  isImageFileType(file: File): boolean {
    return file.type.startsWith('image/');
  }

  imageUrls = signal<Map<number, string>>(new Map());
  private http = inject(HttpClient);
  private destroy$ = new Subject<void>();

  getAttachmentImageUrl(attachmentId: number): string {
    const urls = this.imageUrls();

    // Return cached URL if available
    if (urls.has(attachmentId)) {
      return urls.get(attachmentId)!;
    }

    // Use HttpClient to fetch image with proper auth interceptor
    const url = `${environment.apiUrl}/tasks/attachments/${attachmentId}/download`;

    console.log('Fetching image from:', url);

    // Use HttpClient with blob response type
    this.http.get(url, { responseType: 'blob' }).subscribe({
      next: (blob) => {
        console.log('Image blob received, size:', blob.size, 'type:', blob.type);
        const blobUrl = URL.createObjectURL(blob);
        console.log('Created blob URL:', blobUrl);
        const newUrls = new Map(this.imageUrls());
        newUrls.set(attachmentId, blobUrl);
        this.imageUrls.set(newUrls);
      },
      error: (error) => {
        console.error('Error loading image:', error);
        console.error('Error status:', error.status);
        console.error('Error message:', error.message);
      }
    });

    // Return placeholder or empty string initially
    return '';
  }

  getFilePreviewUrl(file: File): string {
    return URL.createObjectURL(file);
  }

  ngOnDestroy(): void {
    if (this.headerTimerInterval) {
      clearInterval(this.headerTimerInterval);
      this.headerTimerInterval = null;
    }
    // Clean up blob URLs
    this.imageUrls().forEach(url => URL.revokeObjectURL(url));
    // Clean up subscriptions
    this.destroy$.next();
    this.destroy$.complete();
  }

  deleteExistingAttachment(attachmentId: number): void {
    if (confirm('Are you sure you want to delete this attachment?')) {
      this.attachmentService.deleteAttachment(attachmentId).subscribe({
        next: () => {
          // Remove from the list
          const current = this.existingAttachments();
          this.existingAttachments.set(current.filter(a => a.id !== attachmentId));
          this.showToastNotification('Attachment deleted', 'success');
        },
        error: (err) => {
          console.error('Error deleting attachment:', err);
          this.showToastNotification('Failed to delete attachment', 'error');
        }
      });
    }
  }

  downloadExistingAttachment(attachment: TaskAttachment): void {
    this.attachmentService.downloadAttachment(attachment.id, attachment.originalName);
  }

  showToastNotification(message: string, type: 'success' | 'error' | 'warning' | 'info'): void {
    const duration = 4000; // 4 seconds
    switch (type) {
      case 'success':
        this.message.success(message, { nzDuration: duration });
        break;
      case 'error':
        this.message.error(message, { nzDuration: duration });
        break;
      case 'warning':
        this.message.warning(message, { nzDuration: duration });
        break;
      case 'info':
        this.message.info(message, { nzDuration: duration });
        break;
    }
  }

  hideToast(): void {
    // No-op: ng-zorro messages auto-dismiss
  }

  onTaskTitleChange(): void {
    if (this.newTask.taskTitle && this.newTask.taskTitle.trim() !== '') {
      this.validationErrors.taskTitle = false;
    }
  }

  onAssigneeChange(): void {
    if (this.newTask.assignedTo) {
      this.validationErrors.assignedTo = false;
    }
  }

  addSubtask(): void {
    this.subtasks.push({ name: '', isCompleted: false });

    // Focus on the new subtask input after the view updates
    setTimeout(() => {
      const inputs = this.subtaskInputs?.toArray();
      if (inputs && inputs.length > 0) {
        const lastInput = inputs[inputs.length - 1];
        lastInput.nativeElement.focus();
      }
    }, 0);
  }

  removeSubtask(index: number): void {
    this.subtasks.splice(index, 1);
  }

  removeEmptySubtask(index: number): void {
    // Remove the subtask if it's empty (blank or only whitespace)
    if (this.subtasks[index] && (!this.subtasks[index].name || this.subtasks[index].name.trim() === '')) {
      this.subtasks.splice(index, 1);
    }
  }

  onSubtaskNameChange(index: number, name: string): void {
    this.subtasks[index].name = name;
  }

  getCurrentUserName(): string {
    const user = this.authService.getCurrentUser();
    return user?.userName || 'User';
  }

  getFormattedStartDate(): string {
    if (!this.newTask.startDate) {
      return 'No start date';
    }

    const startDate = new Date(this.newTask.startDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    startDate.setHours(0, 0, 0, 0);

    const diffTime = startDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return 'Today';
    } else if (diffDays === 1) {
      return 'Tomorrow';
    } else if (diffDays === -1) {
      return 'Yesterday';
    } else if (diffDays > 0 && diffDays <= 7) {
      return startDate.toLocaleDateString('en-US', { weekday: 'long' });
    } else if (diffDays < 0) {
      return `${Math.abs(diffDays)} days ago`;
    } else {
      return startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
  }

  openStartDatePicker(): void {
    const input = document.getElementById('startDateInput') as HTMLInputElement;
    if (input) {
      input.showPicker();
    }
  }

  clearStartDate(): void {
    this.newTask.startDate = undefined;
  }

  loadTaskTypes(projectId: number): void {
    // First, add default types from constants
    const defaultTypes = TASK_TYPE_OPTIONS.map(type => ({
      id: `default-${type.value}`,
      name: type.value,
      colorCode: type.color,
      icon: type.icon,
      isEnabled: true,
      isDefault: true  // Mark as default type
    }));

    this.typesService.getProjectTaskTypes(projectId).subscribe({
      next: (customTypes) => {
        const enabledCustomTypes = customTypes.filter(t => t.isEnabled);
        this.taskTypes.set(enabledCustomTypes);

        // Combine default types with custom types
        // Custom types override defaults if they have the same name
        const customTypeNames = new Set(enabledCustomTypes.map(t => t.name));
        const filteredDefaults = defaultTypes.filter(d => !customTypeNames.has(d.name));

        // Combine: custom types first, then non-duplicate defaults
        const combined = [...enabledCustomTypes, ...filteredDefaults];
        this.combinedTaskTypes.set(combined);

        // Set default task type if available and not already set
        if (combined.length > 0 && !this.newTask.taskType) {
          // Prefer 'Feature' as default if available, otherwise first type
          const featureType = combined.find(t => t.name === 'Feature');
          this.newTask.taskType = featureType ? featureType.name : combined[0].name;
        }
        // Bundle: also default the convert-to-task type while the convert modal is open
        if (this.showConvertModal() && !this.convertTaskData.taskType) {
          const featureType = combined.find(t => t.name === 'Feature');
          this.convertTaskData.taskType = featureType ? featureType.name : combined[0]?.name || 'Feature';
        }
      },
      error: (err) => {
        console.error('Error loading task types:', err);
        // Bundle: clear the custom types, still offer the default types
        this.taskTypes.set([]);
        this.combinedTaskTypes.set(defaultTypes);

        if (!this.newTask.taskType) {
          this.newTask.taskType = 'Feature';
        }
        if (this.showConvertModal() && !this.convertTaskData.taskType) {
          this.convertTaskData.taskType = 'Feature';
        }
      }
    });
  }

  openEditTypesModal(): void {
    this.showEditTypesModal.set(true);
  }

  closeEditTypesModal(): void {
    this.showEditTypesModal.set(false);
  }

  onTypesSaved(): void {
    // Reload task types after saving
    if (this.projectId()) {
      this.loadTaskTypes(this.projectId()!);
    }
  }

  /**
   * Permanent project delete from the Settings danger zone, as in the production bundle (chunk-K7MWICAL.js):
   * nz-modal confirm, then DELETE projects/:id/hard?workspaceId. The messages use NzMessageService directly
   * (default duration), as the bundle does.
   */
  confirmDeleteProject(): void {
    const projectId = this.projectId();
    const workspaceId = this.workspaceStateService.activeWorkspaceId();
    if (!projectId) {
      this.message.error('Project ID is missing');
      return;
    }
    if (!workspaceId) {
      this.message.error('Workspace ID is missing');
      return;
    }
    const name = this.project()?.projectName || `#${projectId}`;
    this.modal.confirm({
      nzTitle: 'Delete project?',
      nzContent: `This will permanently delete "${name}" and all related data. This action cannot be undone.`,
      nzOkText: 'Delete',
      nzOkDanger: true,
      nzCancelText: 'Cancel',
      nzOnOk: () => new Promise<void>((resolve, reject) => {
        this.projectService.hardDelete(projectId, workspaceId).subscribe({
          next: () => {
            this.message.success('Project deleted');
            this.router.navigate(['/projects']);
            resolve();
          },
          error: (err) => {
            console.error('Error deleting project:', err);
            this.message.error(err?.error?.message || 'Failed to delete project');
            reject(err);
          }
        });
      })
    });
  }

  toggleStatusDropdown(): void {
    const newState = !this.showStatusDropdown();
    this.closeAllDropdowns();
    this.showStatusDropdown.set(newState);

    if (newState) {
      setTimeout(() => this.positionDropdown(), 0);
    }
  }

  selectStatus(status: string): void {
    this.newTask.status = status;
    this.showStatusDropdown.set(false);
  }

  getSelectedStatusOption() {
    return this.statusOptions.find(opt => opt.value === this.newTask.status) || this.statusOptions[0];
  }

  toggleTypeDropdown(): void {
    const newState = !this.showTypeDropdown();
    this.closeAllDropdowns();
    this.showTypeDropdown.set(newState);

    if (newState) {
      setTimeout(() => this.positionDropdown(), 0);
    }
  }

  selectType(typeName: string): void {
    this.newTask.taskType = typeName;
    this.showTypeDropdown.set(false);
  }

  getSelectedType() {
    const types = this.combinedTaskTypes();
    if (types.length === 0) {
      // Return Feature as default
      return { name: 'Feature', colorCode: '#10b981' };
    }
    const selectedType = types.find(t => t.name === this.newTask.taskType);
    if (selectedType) {
      return selectedType;
    }
    // Try to find in constants if not found in combined types
    const constantType = TASK_TYPE_OPTIONS.find(t => t.value === this.newTask.taskType);
    if (constantType) {
      return { name: constantType.value, colorCode: constantType.color };
    }
    return types[0];
  }

  toggleEstimatedTimeDropdown(): void {
    const newState = !this.showEstimatedTimeDropdown();
    this.closeAllDropdowns();
    this.showEstimatedTimeDropdown.set(newState);
    this.isCustomTimeInput = false;
    this.customTimeUnit = 'hours';
    this.customTimeValue = 0;

    if (newState) {
      setTimeout(() => this.positionDropdown(), 0);
    }
  }

  selectEstimatedTime(hours: number): void {
    this.newTask.estimatedHours = hours;
    this.showEstimatedTimeDropdown.set(false);
    this.isCustomTimeInput = false;
  }

  openCustomTimeInput(): void {
    this.isCustomTimeInput = true;
    this.customTimeUnit = 'hours';
    this.customTimeValue = this.newTask.estimatedHours || 0;
    this.showEstimatedTimeDropdown.set(false);
  }

  closeCustomTimeInput(): void {
    this.isCustomTimeInput = false;
  }

  setCustomTimeUnit(unit: 'hours' | 'minutes'): void {
    if (this.customTimeUnit === unit) return;

    // Convert the value when switching units
    if (unit === 'minutes') {
      this.customTimeValue = Math.round((this.customTimeValue || 0) * 60);
    } else {
      this.customTimeValue = (this.customTimeValue || 0) / 60;
    }
    this.customTimeUnit = unit;
  }

  applyCustomTime(): void {
    if (this.customTimeUnit === 'minutes') {
      this.newTask.estimatedHours = this.customTimeValue / 60;
    } else {
      this.newTask.estimatedHours = this.customTimeValue;
    }
    this.showEstimatedTimeDropdown.set(false);
    this.isCustomTimeInput = false;
  }

  getFormattedEstimatedTime(): string {
    if (!this.newTask.estimatedHours || this.newTask.estimatedHours === 0) {
      return 'Not set';
    }

    const option = this.estimatedTimeOptions.find(opt => opt.value === this.newTask.estimatedHours);
    if (option) {
      return option.label;
    }

    // Format custom time
    const hours = Math.floor(this.newTask.estimatedHours);
    const minutes = Math.round((this.newTask.estimatedHours - hours) * 60);

    if (hours === 0) {
      return `${minutes} min`;
    } else if (minutes === 0) {
      return `${hours}:00 ${hours === 1 ? 'hour' : 'hours'}`;
    } else {
      return `${hours}:${minutes.toString().padStart(2, '0')} hours`;
    }
  }

  toggleRepeatDropdown(): void {
    const newState = !this.showRepeatDropdown();
    this.closeAllDropdowns();
    this.showRepeatDropdown.set(newState);
  }

  selectRepeat(value: string): void {
    if (value === 'custom') {
      this.showRepeatDropdown.set(false);
      this.showCustomRepeatModal.set(true);
    } else {
      this.selectedRepeat = value;
      this.showRepeatDropdown.set(false);
    }
  }

  getRepeatButtonLabel(): string {
    if (!this.selectedRepeat) {
      return 'Set repeats';
    }
    const option = this.repeatOptions.find(opt => opt.value === this.selectedRepeat);
    return option ? option.label : 'Set repeats';
  }

  closeCustomRepeatModal(): void {
    this.showCustomRepeatModal.set(false);
  }

  saveCustomRepeat(): void {
    this.selectedRepeat = 'custom';
    this.showCustomRepeatModal.set(false);
  }

  toggleWeekday(day: number): void {
    const index = this.customRepeatData.selectedWeekdays.indexOf(day);
    if (index > -1) {
      this.customRepeatData.selectedWeekdays.splice(index, 1);
    } else {
      this.customRepeatData.selectedWeekdays.push(day);
    }
  }

  isWeekdaySelected(day: number): boolean {
    return this.customRepeatData.selectedWeekdays.includes(day);
  }

  resetCustomRepeatData(): void {
    this.customRepeatData = {
      frequency: 1,
      unit: 'days',
      selectedWeekdays: [],
      endType: 'never',
      endDate: '',
      occurrences: 1
    };
  }

  captureFormState(): void {
    // Capture the current form state as JSON for comparison
    const formState = {
      task: { ...this.newTask },
      subtasks: [...this.subtasks],
      selectedFiles: this.selectedFiles.map(f => ({ name: f.name, size: f.size })),
      existingAttachments: this.existingAttachments().map(a => a.id)
    };
    this.initialFormState = JSON.stringify(formState);
  }

  hasFormChanged(): boolean {
    // Compare current form state with initial state
    const currentState = {
      task: { ...this.newTask },
      subtasks: [...this.subtasks],
      selectedFiles: this.selectedFiles.map(f => ({ name: f.name, size: f.size })),
      existingAttachments: this.existingAttachments().map(a => a.id)
    };
    const currentFormState = JSON.stringify(currentState);
    return this.initialFormState !== currentFormState;
  }

  onCreateTaskFromCalendar(date: Date): void {
    // Open the create task modal and pre-fill the due date
    this.openCreateModal();

    // Pre-fill the due date with the selected date
    setTimeout(() => {
      // Convert Date to YYYY-MM-DD format for the date input
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      this.newTask.dueDate = `${year}-${month}-${day}`;
    }, 100);
  }

  onCreateEventFromCalendar(date: Date): void {
    // For now, just show a message. You can implement event creation later
    const formattedDate = date.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
    this.showToastNotification(`Event creation for ${formattedDate} - Coming soon!`, 'info');
  }

  setViewMode(mode: 'table' | 'kanban'): void {
    this.viewMode.set(mode);
  }

  getTasksByStatus(status: string): Task[] {
    return this.tasks().filter(task => task.status === status);
  }

  onTaskDragStart(event: DragEvent, task: Task): void {
    event.dataTransfer!.effectAllowed = 'move';
    event.dataTransfer!.setData('taskId', task.id.toString());
  }

  onTaskDrop(event: DragEvent, newStatus: string): void {
    event.preventDefault();
    const taskId = parseInt(event.dataTransfer!.getData('taskId'));
    const task = this.tasks().find(t => t.id === taskId);

    if (task && task.status !== newStatus) {
      // Update task status
      this.taskService.update(taskId, { status: newStatus } as any).subscribe({
        next: () => {
          // Reload tasks
          if (this.projectId()) {
            this.loadTasks(this.projectId()!);
          }
          this.showToastNotification('Task status updated', 'success');
        },
        error: (err) => {
          console.error('Error updating task status:', err);
          this.showToastNotification('Failed to update task status', 'error');
        }
      });
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.dataTransfer!.dropEffect = 'move';
  }

  // ========== TODO METHODS ==========

  loadTodos(projectId: number): void {
    // Bundle: without todos.view, go back to the project's tasks instead of loading
    if (!this.canViewTodos()) {
      const currentId = this.projectId();
      if (currentId) {
        this.router.navigate(['/projects', currentId], { replaceUrl: true });
        this.activeToolTab.set('tasks');
      }
      return;
    }
    console.log('[ProjectDetail] loadTodos called for project:', projectId);
    this.loadingTodos.set(true);
    this.todoService.getByProject(projectId, true).subscribe({
      next: (todos) => {
        console.log('[ProjectDetail] Todos loaded:', todos);
        const activeTodos = todos.filter(t => t.status !== 'Converted');
        const converted = todos.filter(t => t.status === 'Converted');
        console.log('[ProjectDetail] Active todos:', activeTodos.length, 'Converted:', converted.length);
        this.todos.set(activeTodos);
        this.convertedTodos.set(converted);
        this.loadingTodos.set(false);
      },
      error: (err) => {
        console.error('[ProjectDetail] Error loading todos:', err);
        this.loadingTodos.set(false);
        // Bundle: on 403 go back to the project's tasks, then show the toast
        if (err?.status === 403) {
          const currentId = this.projectId();
          if (currentId) {
            this.router.navigate(['/projects', currentId], { replaceUrl: true });
            this.activeToolTab.set('tasks');
          }
        }
        this.showToastNotification('Failed to load todos: ' + (err.error?.message || err.message || 'Unknown error'), 'error');
      }
    });
  }

  loadAnalysis(projectId: number): void {
    console.log('[ProjectDetail] loadAnalysis called for project:', projectId);
    this.loadingAnalysis.set(true);
    this.reportsService.getProjectAnalysis(projectId).subscribe({
      next: (analysis) => {
        console.log('[ProjectDetail] Analysis loaded:', analysis);
        this.projectAnalysis.set(analysis);
        this.loadingAnalysis.set(false);
      },
      error: (err) => {
        console.error('[ProjectDetail] Error loading analysis:', err);
        this.loadingAnalysis.set(false);
        this.showToastNotification('Failed to load analysis: ' + (err.error?.message || err.message || 'Unknown error'), 'error');
      }
    });
    
    // Also load task time analysis
    this.loadTaskTimeAnalysis(projectId);
  }

  loadTaskTimeAnalysis(projectId: number): void {
    this.loadingTaskAnalysis.set(true);
    const startDate = this.dateFilterStart()?.toISOString().split('T')[0];
    const endDate = this.dateFilterEnd()?.toISOString().split('T')[0];
    
    this.reportsService.getTaskTimeAnalysis(projectId, startDate, endDate).subscribe({
      next: (analysis) => {
        console.log('[ProjectDetail] Task time analysis loaded:', analysis);
        this.taskTimeAnalysis.set(analysis);
        this.loadingTaskAnalysis.set(false);
      },
      error: (err) => {
        console.error('[ProjectDetail] Error loading task time analysis:', err);
        this.loadingTaskAnalysis.set(false);
        this.showToastNotification('Failed to load task analysis: ' + (err.error?.message || err.message || 'Unknown error'), 'error');
      }
    });
  }

  applyDateFilter(): void {
    const projectId = this.projectId();
    if (projectId) {
      this.loadTaskTimeAnalysis(projectId);
    }
  }

  resetDateFilter(): void {
    this.dateFilterStart.set(null);
    this.dateFilterEnd.set(null);
    const projectId = this.projectId();
    if (projectId) {
      this.loadTaskTimeAnalysis(projectId);
    }
  }

  getGradeBadgeClass(grade: string): string {
    const gradeMap: { [key: string]: string } = {
      'Excellent': 'badge-excellent',
      'Good': 'badge-good',
      'Fair': 'badge-fair',
      'Poor': 'badge-poor',
      'No Estimate': 'badge-no-estimate'
    };
    return gradeMap[grade] || 'badge-default';
  }

  onStartDateChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    const value = target.value;
    this.dateFilterStart.set(value ? new Date(value) : null);
  }

  onEndDateChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    const value = target.value;
    this.dateFilterEnd.set(value ? new Date(value) : null);
  }

  openTodoModal(todo?: ProjectTodo): void {
    // Load users if not already loaded
    if (this.users().length === 0) {
      this.loadUsers();
    }

    // Bundle (chunk-K7MWICAL.js): the todo form holds only title and description
    if (todo) {
      this.editingTodoId.set(todo.id);
      this.newTodo = {
        projectId: todo.projectId,
        title: todo.title,
        description: todo.description,
      };
    } else {
      this.editingTodoId.set(null);
      this.newTodo = {
        projectId: this.projectId() || 0,
        title: '',
        description: '',
      };
    }
    this.showTodoModal.set(true);
  }

  closeTodoModal(): void {
    this.showTodoModal.set(false);
    this.editingTodoId.set(null);
    this.newTodo = { projectId: 0, title: '' };
  }

  saveTodo(): void {
    if (!this.newTodo.title.trim()) {
      this.showToastNotification('Title is required', 'error');
      return;
    }

    const projectId = this.projectId();
    if (!projectId) {
      this.showToastNotification('Project ID is missing', 'error');
      return;
    }

    if (this.editingTodoId()) {
      // Update: bundle sends only {title, description}
      const updateData: UpdateProjectTodoDto = { title: this.newTodo.title, description: this.newTodo.description };
      this.todoService.update(projectId, this.editingTodoId()!, updateData).subscribe({
        next: () => {
          this.showToastNotification('Todo updated successfully', 'success');
          this.closeTodoModal();
          this.loadTodos(projectId);
        },
        error: (err) => {
          console.error('Error updating todo:', err);
          this.showToastNotification(err.error?.message || 'Failed to update todo', 'error');
        }
      });
    } else {
      // Create: bundle sends only {projectId, title, description}
      this.todoService.create(projectId, { projectId, title: this.newTodo.title, description: this.newTodo.description }).subscribe({
        next: () => {
          this.showToastNotification('Todo created successfully', 'success');
          this.closeTodoModal();
          this.loadTodos(projectId);
        },
        error: (err) => {
          console.error('Error creating todo:', err);
          this.showToastNotification(err.error?.message || 'Failed to create todo', 'error');
        }
      });
    }
  }

  editTodo(todo: ProjectTodo): void {
    this.openTodoModal(todo);
  }

  deleteTodo(todoId: number): void {
    if (!confirm('Are you sure you want to delete this todo?')) {
      return;
    }

    const projectId = this.projectId();
    if (!projectId) {
      return;
    }

    this.todoService.delete(projectId, todoId).subscribe({
      next: () => {
        this.showToastNotification('Todo deleted successfully', 'success');
        this.loadTodos(projectId);
      },
      error: (err) => {
        console.error('Error deleting todo:', err);
        this.showToastNotification(err.error?.message || 'Failed to delete todo', 'error');
      }
    });
  }


  removeTodoFromSelection(todoId: number): void {
    const current = this.selectedTodoIds();
    this.selectedTodoIds.set(current.filter(id => id !== todoId));
  }

  getSelectedTodos(): ProjectTodo[] {
    const selectedIds = this.selectedTodoIds();
    return this.todos().filter(t => selectedIds.includes(t.id));
  }

  toggleSelectAll(checked: boolean): void {
    if (checked) {
      const pendingTodoIds = this.todos()
        .filter(t => t.status === 'Pending')
        .map(t => t.id);
      this.selectedTodoIds.set(pendingTodoIds);
    } else {
      this.selectedTodoIds.set([]);
    }
  }

  toggleTodoSelection(todoId: number, checked: boolean): void {
    const current = this.selectedTodoIds();
    if (checked) {
      this.selectedTodoIds.set([...current, todoId]);
    } else {
      this.selectedTodoIds.set(current.filter(id => id !== todoId));
    }
  }

  getPriorityColor(priority: string): string {
    switch (priority?.toLowerCase()) {
      case 'high':
        return 'red';
      case 'medium':
        return 'orange';
      case 'low':
        return 'blue';
      default:
        return 'default';
    }
  }

  getStatusColor(status: string): string {
    switch (status?.toLowerCase()) {
      case 'pending':
        return 'default';
      case 'in progress':
        return 'processing';
      case 'completed':
        return 'success';
      case 'converted':
        return 'purple';
      default:
        return 'default';
    }
  }

  allTodosSelected(): boolean {
    const pendingTodos = this.todos().filter(t => t.status === 'Pending');
    if (pendingTodos.length === 0) return false;
    return pendingTodos.every(t => this.selectedTodoIds().includes(t.id));
  }

  openConvertModal(): void {
    // Load users if not already loaded
    if (this.users().length === 0) {
      this.loadUsers();
    }

    const selectedTodos = this.getSelectedTodos();
    if (selectedTodos.length === 0) {
      this.showToastNotification('Please select at least one todo', 'error');
      return;
    }

    // Bundle: reload the project's task types for the "Task Type" select
    const projectId = this.projectId();
    if (projectId) {
      this.loadTaskTypes(projectId);
    }

    // Combine todos data
    const titles = selectedTodos.map(t => t.title).join(', ');
    const descriptions = selectedTodos
      .filter(t => t.description)
      .map(t => t.description)
      .join('\n\n');

    const highestPriority = selectedTodos.reduce((highest, todo) => {
      if (!todo.priority) return highest;
      const priorityOrder = { High: 3, Medium: 2, Low: 1 };
      return !highest || (priorityOrder[todo.priority] > priorityOrder[highest]) ? todo.priority : highest;
    }, null as 'High' | 'Medium' | 'Low' | null);

    const firstAssigned = selectedTodos.find(t => t.assignedTo)?.assignedTo;

    this.convertTaskData = {
      taskTitle: titles,
      taskDescription: descriptions || undefined,
      priority: highestPriority || undefined,
      assignedTo: firstAssigned,
    };

    this.showConvertModal.set(true);
  }

  closeConvertModal(): void {
    this.showConvertModal.set(false);
    this.convertTaskData = { taskTitle: '' };
  }

  convertToTask(): void {
    if (!this.convertTaskData.taskTitle.trim()) {
      this.showToastNotification('Task title is required', 'error');
      return;
    }

    const projectId = this.projectId();
    if (!projectId) {
      this.showToastNotification('Project ID is missing', 'error');
      return;
    }

    const selectedIds = this.selectedTodoIds();
    if (selectedIds.length === 0) {
      this.showToastNotification('Please select at least one todo', 'error');
      return;
    }

    const convertDto: ConvertTodosDto = {
      todoIds: selectedIds,
      taskData: this.convertTaskData,
    };

    this.todoService.convertToTask(projectId, convertDto).subscribe({
      next: (result) => {
        this.showToastNotification(`Successfully converted ${result.convertedTodos.length} todo(s) to task`, 'success');
        this.closeConvertModal();
        this.selectedTodoIds.set([]);
        this.loadTodos(projectId);
        // Reload tasks to show the new task
        this.loadTasks(projectId);
      },
      error: (err) => {
        console.error('Error converting todos:', err);
        this.showToastNotification(err.error?.message || 'Failed to convert todos to task', 'error');
      }
    });
  }

  // Permission check methods
  isAssignedUser(task: Task): boolean {
    const currentUser = this.authService.getCurrentUser();
    if (!task || !currentUser) return false;
    return task.assignedTo === currentUser.id;
  }

  canEditTask(task: Task): boolean {
    // Assigned users can edit (but only status in detail panel)
    // Project managers with tasks.edit permission can edit all
    return this.isAssignedUser(task);
  }
}
