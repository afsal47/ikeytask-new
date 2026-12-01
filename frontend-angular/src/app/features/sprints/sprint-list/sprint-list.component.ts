import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextarea } from 'primeng/inputtextarea';
import { DropdownModule } from 'primeng/dropdown';
import { CalendarModule } from 'primeng/calendar';
import { TagModule } from 'primeng/tag';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { MessageModule } from 'primeng/message';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToastModule } from 'primeng/toast';
import { ConfirmationService, MessageService } from 'primeng/api';
import { SprintService, Sprint, CreateSprintDto } from '../../../core/services/sprint.service';
import { ProjectService, Project } from '../../../core/services/project.service';

@Component({
  selector: 'app-sprint-list',
  standalone: true,
  imports: [
    CommonModule, 
    FormsModule,
    ButtonModule,
    DialogModule,
    InputTextModule,
    InputTextarea,
    DropdownModule,
    CalendarModule,
    TagModule,
    ProgressSpinnerModule,
    MessageModule,
    ConfirmDialogModule,
    ToastModule
  ],
  providers: [ConfirmationService, MessageService],
  templateUrl: './sprint-list.component.html',
  styleUrl: './sprint-list.component.scss'
})
export class SprintListComponent implements OnInit {
  sprints = signal<Sprint[]>([]);
  projects = signal<Project[]>([]);
  loading = signal(false);
  error = signal('');
  success = signal('');
  
  // Modal state
  showModal = signal(false);
  isEditing = signal(false);
  currentSprintId = signal<number | null>(null);
  
  // Filter
  selectedProjectId = signal<number | undefined>(undefined);
  
  // Form fields
  projectId: number | undefined = undefined;
  sprintName = '';
  sprintDescription = '';
  startDate: Date | null = null;
  endDate: Date | null = null;
  status = 'Planning';

  projectOptions: any[] = [];
  
  get filteredProjectOptions(): any[] {
    return this.projectOptions.filter(p => p.value != null);
  }
  
  statusOptions = [
    { label: 'Planning', value: 'Planning' },
    { label: 'Active', value: 'Active' },
    { label: 'Completed', value: 'Completed' }
  ];

  constructor(
    private sprintService: SprintService,
    private projectService: ProjectService,
    private confirmationService: ConfirmationService,
    private messageService: MessageService
  ) {}

  ngOnInit(): void {
    this.loadProjects();
    this.loadSprints();
  }

  loadProjects(): void {
    this.projectService.getAll().subscribe({
      next: (projects) => {
        this.projects.set(projects);
        this.projectOptions = [
          { label: 'All Projects', value: undefined },
          ...projects.map(p => ({ label: p.projectName, value: p.id }))
        ];
      },
      error: () => {
        this.error.set('Failed to load projects');
      }
    });
  }

  loadSprints(): void {
    this.loading.set(true);
    this.error.set('');
    
    this.sprintService.getAllSprints(this.selectedProjectId()).subscribe({
      next: (sprints) => {
        this.sprints.set(sprints);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Failed to load sprints. Please try again.');
        this.loading.set(false);
      }
    });
  }

  onProjectFilterChange(): void {
    this.loadSprints();
  }

  openAddModal(): void {
    this.resetForm();
    this.isEditing.set(false);
    this.showModal.set(true);
  }

  openEditModal(sprint: Sprint): void {
    this.projectId = sprint.projectId;
    this.sprintName = sprint.sprintName;
    this.sprintDescription = sprint.sprintDescription || '';
    this.startDate = new Date(sprint.startDate);
    this.endDate = new Date(sprint.endDate);
    this.status = sprint.status;
    this.currentSprintId.set(sprint.id);
    this.isEditing.set(true);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.resetForm();
  }

  resetForm(): void {
    this.projectId = undefined;
    this.sprintName = '';
    this.sprintDescription = '';
    this.startDate = null;
    this.endDate = null;
    this.status = 'Planning';
    this.currentSprintId.set(null);
    this.error.set('');
  }

  onSubmit(): void {
    // Validation
    if (!this.projectId || !this.sprintName || !this.startDate || !this.endDate) {
      this.messageService.add({ severity: 'warn', summary: 'Validation', detail: 'Please fill in all required fields' });
      return;
    }

    if (this.startDate && this.endDate && this.startDate >= this.endDate) {
      this.messageService.add({ severity: 'warn', summary: 'Validation', detail: 'End date must be after start date' });
      return;
    }

    this.loading.set(true);
    this.error.set('');

    if (this.isEditing()) {
      this.updateSprint();
    } else {
      this.createSprint();
    }
  }

  createSprint(): void {
    if (!this.startDate || !this.endDate) return;
    
    const sprintData: CreateSprintDto = {
      projectId: Number(this.projectId),
      sprintName: this.sprintName,
      sprintDescription: this.sprintDescription || undefined,
      startDate: this.startDate.toISOString(),
      endDate: this.endDate.toISOString(),
      status: this.status
    };

    this.sprintService.createSprint(sprintData).subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: 'Success', detail: 'Sprint created successfully' });
        this.closeModal();
        this.loadSprints();
      },
      error: (err) => {
        this.messageService.add({ severity: 'error', summary: 'Error', detail: err.error?.message || 'Failed to create sprint' });
        this.loading.set(false);
      }
    });
  }

  updateSprint(): void {
    const sprintId = this.currentSprintId();
    if (!sprintId || !this.startDate || !this.endDate) return;

    const sprintData: any = {
      sprintName: this.sprintName,
      sprintDescription: this.sprintDescription || undefined,
      startDate: this.startDate.toISOString(),
      endDate: this.endDate.toISOString(),
      status: this.status
    };

    this.sprintService.updateSprint(sprintId, sprintData).subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: 'Success', detail: 'Sprint updated successfully' });
        this.closeModal();
        this.loadSprints();
      },
      error: (err) => {
        this.messageService.add({ severity: 'error', summary: 'Error', detail: err.error?.message || 'Failed to update sprint' });
        this.loading.set(false);
      }
    });
  }

  deleteSprint(sprint: Sprint): void {
    this.confirmationService.confirm({
      message: `Are you sure you want to delete "${sprint.sprintName}"?`,
      header: 'Confirm Delete',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.sprintService.deleteSprint(sprint.id).subscribe({
          next: () => {
            this.messageService.add({ severity: 'success', summary: 'Success', detail: 'Sprint deleted successfully' });
            this.loadSprints();
          },
          error: (err) => {
            this.messageService.add({ severity: 'error', summary: 'Error', detail: err.error?.message || 'Failed to delete sprint' });
          }
        });
      }
    });
  }

  getStatusSeverity(status: string): string {
    const statusMap: { [key: string]: string } = {
      'Planning': 'secondary',
      'Active': 'success',
      'Completed': 'info'
    };
    return statusMap[status] || 'secondary';
  }

  getDaysRemaining(endDate: string): number {
    const end = new Date(endDate);
    const today = new Date();
    const diffTime = end.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  }

  getSprintDuration(startDate: string, endDate: string): number {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = end.getTime() - start.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  }
}
