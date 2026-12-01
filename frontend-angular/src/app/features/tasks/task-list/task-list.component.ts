import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextarea } from 'primeng/inputtextarea';
import { DropdownModule } from 'primeng/dropdown';
import { CalendarModule } from 'primeng/calendar';
import { CheckboxModule } from 'primeng/checkbox';
import { TagModule } from 'primeng/tag';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { TaskService, Task, TaskStatus } from '../../../core/services/task.service';
import { ProjectService, Project } from '../../../core/services/project.service';
import { UserService, User } from '../../../core/services/user.service';
import { AuthService } from '../../../core/services/auth.service';
import { HasPermissionDirective } from '../../../core/directives/has-permission.directive';
import { TaskDetailPanelComponent } from '../task-detail-panel/task-detail-panel.component';
import { 
  TASK_TYPE_OPTIONS, 
  TASK_STATUS_OPTIONS,
  TaskTypeOption,
  StatusOption 
} from '../../../core/constants/task.constants';

@Component({
  selector: 'app-task-list',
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
    DropdownModule,
    CalendarModule,
    CheckboxModule,
    TagModule,
    ProgressSpinnerModule,
    ToastModule,
    TaskDetailPanelComponent
  ],
  providers: [MessageService],
  templateUrl: './task-list.component.html',
  styleUrl: './task-list.component.scss'
})
export class TaskListComponent implements OnInit {
  tasks = signal<any[]>([]);
  projects = signal<Project[]>([]);
  users = signal<User[]>([]);
  loading = signal(true);
  showCreateModal = signal(false);
  isTasksExpanded = signal(true);
  filterProjectId = signal<number | undefined>(undefined);
  
  // Grouped tasks by project (for My Work view)
  tasksByProject = signal<Map<number, any[]>>(new Map());
  expandedProjects = signal<Set<number>>(new Set());
  
  // Computed: Projects with tasks (for template)
  projectsWithTasks = signal<Array<{ projectId: number; projectName: string; taskCount: number }>>([]);
  
  // Task detail panel (same as project detail page)
  selectedTaskId = signal<number | null>(null);
  showTaskPanel = signal(false);
  
  // Computed property to check if we're in "My Work" mode
  isMyWorkMode = () => !this.filterProjectId();
  
  // Options from constants
  taskTypeOptions = TASK_TYPE_OPTIONS;
  statusOptions = TASK_STATUS_OPTIONS;
  
  // Formatted options for PrimeNG dropdowns
  taskTypeDropdownOptions: any[] = TASK_TYPE_OPTIONS.map(opt => ({ label: opt.label, value: opt.value }));
  statusDropdownOptions: any[] = TASK_STATUS_OPTIONS.map(opt => ({ label: opt.label, value: opt.value }));
  priorityOptions = [
    { label: 'None', value: 'None' },
    { label: 'Low', value: 'Low' },
    { label: 'Medium', value: 'Medium' },
    { label: 'High', value: 'High' }
  ];
  
  projectOptions: any[] = [];
  userOptions: any[] = [];
  
  newTask: Partial<Task> = {
    taskTitle: '',
    taskDescription: '',
    taskType: 'Feature',
    priority: 'None',
    status: 'Scheduled'
  };

  constructor(
    private taskService: TaskService,
    private projectService: ProjectService,
    private userService: UserService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router,
    private messageService: MessageService
  ) {}


  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['projectId']) {
        this.filterProjectId.set(+params['projectId']);
      }
      this.loadData();
    });
  }

  loadData(): void {
    this.loading.set(true);
    const projectId = this.filterProjectId();
    
    // Load tasks based on whether projectId is provided
    // If no projectId, load "My Work" tasks (all tasks assigned to current user)
    const tasksPromise = projectId 
      ? this.taskService.getAll(projectId).toPromise()
      : this.taskService.getMyWorkTasks().toPromise();
    
    Promise.all([
      tasksPromise,
      this.projectService.getAll().toPromise(),
      this.userService.getAllUsers().toPromise()
    ]).then(([tasks, projects, users]) => {
      this.tasks.set(tasks || []);
      this.projects.set(projects || []);
      console.log('Users loaded in loadData:', users);
      this.users.set(users || []);
      
      // Group tasks by project if in My Work mode
      if (this.isMyWorkMode()) {
        this.groupTasksByProject(tasks || []);
      } else {
        this.projectsWithTasks.set([]);
      }
      
      // Update dropdown options
      this.projectOptions = (projects || []).map(p => ({ label: p.projectName, value: p.id }));
      this.userOptions = (users || []).map(u => ({ label: u.userName, value: u.id }));
      
      this.loading.set(false);
    }).catch((err) => {
      console.error('Error loading data:', err);
      this.loading.set(false);
      // Ensure users array is set even on error
      if (this.users().length === 0) {
        this.users.set([]);
      }
    });
  }

  groupTasksByProject(tasks: any[]): void {
    const grouped = new Map<number, any[]>();
    
    if (!tasks || tasks.length === 0) {
      this.tasksByProject.set(grouped);
      this.projectsWithTasks.set([]);
      return;
    }
    
    tasks.forEach(task => {
      // Try multiple ways to get projectId
      const projectId = task.projectId || task.project?.id || (task.project && typeof task.project === 'object' ? task.project.id : null);
      
      if (projectId) {
        if (!grouped.has(projectId)) {
          grouped.set(projectId, []);
        }
        grouped.get(projectId)!.push(task);
      }
    });
    
    this.tasksByProject.set(grouped);
    
    // Expand all projects by default
    const allProjectIds = Array.from(grouped.keys());
    this.expandedProjects.set(new Set(allProjectIds));
    
    // Update projects with tasks list
    this.updateProjectsWithTasks();
  }

  toggleProject(projectId: number): void {
    const expanded = new Set(this.expandedProjects());
    if (expanded.has(projectId)) {
      expanded.delete(projectId);
    } else {
      expanded.add(projectId);
    }
    this.expandedProjects.set(expanded);
  }

  isProjectExpanded(projectId: number): boolean {
    return this.expandedProjects().has(projectId);
  }

  getProjectTasks(projectId: number): any[] {
    return this.tasksByProject().get(projectId) || [];
  }

  updateProjectsWithTasks(): void {
    const projects = this.projects();
    const grouped = this.tasksByProject();
    const result: Array<{ projectId: number; projectName: string; taskCount: number }> = [];
    
    grouped.forEach((tasks, projectId) => {
      if (tasks.length === 0) return; // Skip empty groups
      
      const project = projects.find(p => p.id === projectId);
      if (project) {
        result.push({
          projectId,
          projectName: project.projectName,
          taskCount: tasks.length
        });
      } else {
        // If project not found in projects list, try to get name from task
        const task = tasks[0];
        const projectName = task?.project?.projectName || task?.project?.name || `Project ${projectId}`;
        result.push({
          projectId,
          projectName: projectName,
          taskCount: tasks.length
        });
      }
    });
    
    // Sort by project name
    this.projectsWithTasks.set(result.sort((a, b) => a.projectName.localeCompare(b.projectName)));
  }

  getProjectsWithTasks(): Array<{ projectId: number; projectName: string; taskCount: number }> {
    return this.projectsWithTasks();
  }

  toggleTasksSection(): void {
    this.isTasksExpanded.update(value => !value);
  }

  openCreateModal(): void {
    // Ensure users are loaded before opening modal
    if (this.users().length === 0) {
      this.userService.getAllUsers().subscribe({
        next: (users) => {
          this.users.set(users || []);
          this.showCreateModal.set(true);
        },
        error: (err) => {
          console.error('Error loading users:', err);
          // Still open modal even if users fail to load
          this.showCreateModal.set(true);
        }
      });
    } else {
      this.showCreateModal.set(true);
    }
  }

  closeCreateModal(): void {
    this.showCreateModal.set(false);
    this.resetNewTask();
  }

  resetNewTask(): void {
    this.newTask = {
      taskTitle: '',
      taskDescription: '',
      taskType: 'Feature',  // Default to Feature which matches backend
      priority: 'None',
      status: 'Scheduled'
    };
  }

  createTask(): void {
    if (!this.newTask.taskTitle || !this.newTask.projectId || !this.newTask.assignedTo) {
      this.messageService.add({ severity: 'warn', summary: 'Validation', detail: 'Please fill in all required fields' });
      return;
    }

    // Ensure projectId and assignedTo are numbers
    const taskData = {
      ...this.newTask,
      projectId: Number(this.newTask.projectId),
      assignedTo: Number(this.newTask.assignedTo)
    };

    this.taskService.create(taskData as Task).subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: 'Success', detail: 'Task created successfully' });
        this.loadData();
        this.closeCreateModal();
      },
      error: (err) => {
        console.error('Error creating task:', err);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: err.error?.message || 'Failed to create task. Please try again.' });
      }
    });
  }

  viewTaskDetail(taskId: number): void {
    // Open task detail panel (same as project detail page)
    this.selectedTaskId.set(taskId);
    this.showTaskPanel.set(true);
  }

  closeTaskPanel(): void {
    this.showTaskPanel.set(false);
    this.selectedTaskId.set(null);
  }

  onTaskUpdated(updatedTask: Task): void {
    // Reload tasks to refresh the list
    this.loadData();
  }

  onRowClick(event: any): void {
    if (event?.data?.id) {
      this.viewTaskDetail(event.data.id);
    }
  }

  onTaskClick(task: any): void {
    if (task?.id) {
      this.viewTaskDetail(task.id);
    }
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

  formatHours(hours: number): string {
    if (!hours || hours === 0) return '?';
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    if (m === 0) return `${h}h`;
    return `${h}:${m.toString().padStart(2, '0')}h`;
  }

  toggleTaskMenu(taskId: number): void {
    // TODO: Implement task menu toggle
    console.log('Toggle menu for task:', taskId);
  }

  getStatusSeverity(status: string): string {
    const statusMap: { [key: string]: string } = {
      'Scheduled': 'info',
      'In Progress': 'warning',
      'Done': 'success'
    };
    return statusMap[status] || 'secondary';
  }

  getStatusColor(status: string): string {
    return this.taskService.getStatusColor(status);
  }

  getPrioritySeverity(priority: string): string {
    const priorityMap: { [key: string]: string } = {
      'High': 'danger',
      'Medium': 'warning',
      'Low': 'info',
      'None': 'secondary'
    };
    return priorityMap[priority] || 'secondary';
  }

  getTypeSeverity(type: string): string {
    const typeMap: { [key: string]: string } = {
      'Feature': 'info',
      'Bug': 'danger',
      'Improvement': 'warning',
      'Refactor': 'secondary',
      'Operational': 'secondary'
    };
    return typeMap[type] || 'secondary';
  }
}
