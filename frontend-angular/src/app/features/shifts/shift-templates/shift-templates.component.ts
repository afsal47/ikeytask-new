import { Component, OnInit, signal, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextarea } from 'primeng/inputtextarea';
import { DropdownModule } from 'primeng/dropdown';
import { TagModule } from 'primeng/tag';
import { CheckboxModule } from 'primeng/checkbox';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { ToastModule } from 'primeng/toast';
import { MessageModule } from 'primeng/message';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { RouterLink } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ShiftService, ShiftTemplate, CreateShiftTemplateDto, UpdateShiftTemplateDto } from '../../../core/services/shift.service';
import { WorkspaceService, Workspace } from '../../../core/services/workspace.service';
import { WorkspaceStateService } from '../../../core/services/workspace-state.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-shift-templates',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    ButtonModule,
    TableModule,
    DialogModule,
    InputTextModule,
    InputTextarea,
    DropdownModule,
    TagModule,
    CheckboxModule,
    ProgressSpinnerModule,
    ToastModule,
    MessageModule,
    ConfirmDialogModule
  ],
  providers: [ConfirmationService, MessageService],
  templateUrl: './shift-templates.component.html',
  styleUrl: './shift-templates.component.scss'
})
export class ShiftTemplatesComponent implements OnInit {
  templates = signal<ShiftTemplate[]>([]);
  loading = signal(false);
  error = signal('');

  // Modal state
  showModal = signal(false);
  isEditing = signal(false);
  currentTemplateId = signal<number | null>(null);

  // Form fields
  shiftName = '';
  shiftCode = '';
  description = '';
  startTime = '09:00';
  endTime = '17:00';
  workingDays: number[] = [1, 2, 3, 4, 5]; // Mon-Fri default
  timezone = 'UTC';
  breakStartTime = '';
  breakEndTime = '';
  isDefault = false;
  status = 'Active';

  // Workspaces
  workspaces = signal<Workspace[]>([]);
  workspaceOptions: any[] = [];
  selectedWorkspaceId: number | null = null;

  // Day options
  dayOptions = [
    { label: 'Sunday', value: 0 },
    { label: 'Monday', value: 1 },
    { label: 'Tuesday', value: 2 },
    { label: 'Wednesday', value: 3 },
    { label: 'Thursday', value: 4 },
    { label: 'Friday', value: 5 },
    { label: 'Saturday', value: 6 }
  ];

  timezoneOptions = [
    { label: 'UTC', value: 'UTC' },
    { label: 'America/New_York', value: 'America/New_York' },
    { label: 'America/Chicago', value: 'America/Chicago' },
    { label: 'America/Denver', value: 'America/Denver' },
    { label: 'America/Los_Angeles', value: 'America/Los_Angeles' },
    { label: 'Europe/London', value: 'Europe/London' },
    { label: 'Europe/Paris', value: 'Europe/Paris' },
    { label: 'Asia/Dubai', value: 'Asia/Dubai' },
    { label: 'Asia/Kolkata', value: 'Asia/Kolkata' },
    { label: 'Asia/Tokyo', value: 'Asia/Tokyo' }
  ];

  statusOptions = [
    { label: 'Active', value: 'Active' },
    { label: 'Inactive', value: 'Inactive' }
  ];

  private confirmationService = inject(ConfirmationService);
  private messageService = inject(MessageService);

  constructor(
    private shiftService: ShiftService,
    private workspaceService: WorkspaceService,
    public workspaceStateService: WorkspaceStateService, // public: the template reads activeWorkspaceIsOwner()
    private authService: AuthService
  ) {
    effect(() => {
      const workspaceId = this.workspaceStateService.activeWorkspaceId();
      if (workspaceId) {
        this.loadTemplates();
      }
    });
  }

  ngOnInit(): void {
    this.loadWorkspaces();
    this.loadTemplates();
  }

  loadWorkspaces(): void {
    const user = this.authService.getCurrentUser();
    if (user?.tenantId) {
      if (user.workspaces && user.workspaces.length > 0) {
        const mappedWorkspaces = user.workspaces.map(ws => ({
          id: ws.id,
          tenantId: user.tenantId,
          workspaceCode: ws.workspaceCode,
          workspaceName: ws.workspaceName,
          description: ws.description,
          status: ws.status,
          createdDate: new Date().toISOString(),
          updatedDate: new Date().toISOString(),
        }));
        this.workspaces.set(mappedWorkspaces);
        this.workspaceOptions = [
          { label: 'Global (All Workspaces)', value: null },
          ...mappedWorkspaces.map(ws => ({ label: ws.workspaceName, value: ws.id }))
        ];
      } else {
        this.workspaceService.getByTenant(user.tenantId).subscribe({
          next: (workspaces) => {
            this.workspaces.set(workspaces);
            this.workspaceOptions = [
              { label: 'Global (All Workspaces)', value: null },
              ...workspaces.map(ws => ({ label: ws.workspaceName, value: ws.id }))
            ];
          },
          error: (err) => console.error('Error loading workspaces:', err)
        });
      }
    }
  }

  loadTemplates(): void {
    this.loading.set(true);
    this.error.set('');

    const workspaceId = this.workspaceStateService.activeWorkspaceId();
    this.shiftService.getShiftTemplates(workspaceId || undefined).subscribe({
      next: (templates) => {
        this.templates.set(templates);
        this.loading.set(false);
      },
      error: (err) => {
        // Bundle (chunk-AMF3UAN3.js): clear the list and toast the server's message; no page error
        this.templates.set([]);
        this.loading.set(false);
        const detail = err.error?.message || 'Failed to load shift templates';
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail
        });
      }
    });
  }

  openAddModal(): void {
    this.isEditing.set(false);
    this.currentTemplateId.set(null);
    this.resetForm();
    this.showModal.set(true);
  }

  openEditModal(template: ShiftTemplate): void {
    this.isEditing.set(true);
    this.currentTemplateId.set(template.id);
    this.shiftName = template.shiftName;
    this.shiftCode = template.shiftCode;
    this.description = template.description || '';
    this.startTime = template.startTime;
    this.endTime = template.endTime;
    this.workingDays = this.parseWorkingDays(template.workingDays);
    this.timezone = template.timezone || 'UTC';
    this.breakStartTime = template.breakStartTime || '';
    this.breakEndTime = template.breakEndTime || '';
    this.isDefault = template.isDefault;
    this.status = template.status;
    this.selectedWorkspaceId = template.workspaceId || null;
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.resetForm();
    this.error.set('');
  }

  resetForm(): void {
    this.shiftName = '';
    this.shiftCode = '';
    this.description = '';
    this.startTime = '09:00';
    this.endTime = '17:00';
    this.workingDays = [1, 2, 3, 4, 5];
    this.timezone = 'UTC';
    this.breakStartTime = '';
    this.breakEndTime = '';
    this.isDefault = false;
    this.status = 'Active';
    // Bundle: new templates go to the active workspace
    const activeWorkspaceId = this.workspaceStateService.activeWorkspaceId();
    this.selectedWorkspaceId = activeWorkspaceId || null;
  }

  onSubmit(): void {
    if (!this.shiftName || !this.shiftCode || !this.startTime || !this.endTime || this.workingDays.length === 0) {
      this.error.set('Please fill in all required fields');
      return;
    }

    this.loading.set(true);
    this.error.set('');

    const workingDaysString = this.workingDays.sort((a, b) => a - b).join(',');

    if (this.isEditing() && this.currentTemplateId()) {
      const updateData: UpdateShiftTemplateDto = {
        shiftName: this.shiftName,
        description: this.description,
        startTime: this.startTime,
        endTime: this.endTime,
        workingDays: workingDaysString,
        timezone: this.timezone,
        breakStartTime: this.breakStartTime || undefined,
        breakEndTime: this.breakEndTime || undefined,
        isDefault: this.isDefault,
        status: this.status
      };

      this.shiftService.updateShiftTemplate(this.currentTemplateId()!, updateData).subscribe({
        next: () => {
          this.messageService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Shift template updated successfully'
          });
          this.closeModal();
          this.loadTemplates();
        },
        error: (err) => {
          this.error.set(err.error?.message || 'Failed to update shift template');
          this.loading.set(false);
        }
      });
    } else {
      const createData: CreateShiftTemplateDto = {
        workspaceId: this.selectedWorkspaceId || undefined,
        shiftName: this.shiftName,
        shiftCode: this.shiftCode,
        description: this.description,
        startTime: this.startTime,
        endTime: this.endTime,
        workingDays: workingDaysString,
        timezone: this.timezone,
        breakStartTime: this.breakStartTime || undefined,
        breakEndTime: this.breakEndTime || undefined,
        isDefault: this.isDefault
      };

      this.shiftService.createShiftTemplate(createData).subscribe({
        next: () => {
          this.messageService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Shift template created successfully'
          });
          this.closeModal();
          this.loadTemplates();
        },
        error: (err) => {
          this.error.set(err.error?.message || 'Failed to create shift template');
          this.loading.set(false);
        }
      });
    }
  }

  deleteTemplate(template: ShiftTemplate): void {
    this.confirmationService.confirm({
      message: `Are you sure you want to delete "${template.shiftName}"?`,
      header: 'Confirm Delete',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.shiftService.deleteShiftTemplate(template.id).subscribe({
          next: () => {
            this.messageService.add({
              severity: 'success',
              summary: 'Success',
              detail: 'Shift template deleted successfully'
            });
            this.loadTemplates();
          },
          error: (err) => {
            this.messageService.add({
              severity: 'error',
              summary: 'Error',
              detail: err.error?.message || 'Failed to delete shift template'
            });
          }
        });
      }
    });
  }

  toggleDay(day: number): void {
    const index = this.workingDays.indexOf(day);
    if (index > -1) {
      this.workingDays.splice(index, 1);
    } else {
      this.workingDays.push(day);
      this.workingDays.sort((a, b) => a - b);
    }
  }

  isDaySelected(day: number): boolean {
    return this.workingDays.includes(day);
  }

  parseWorkingDays(daysString: string): number[] {
    if (!daysString) return [];
    return daysString.split(',').map(d => parseInt(d.trim(), 10)).filter(d => !isNaN(d));
  }

  getWorkingDaysLabel(template: ShiftTemplate): string {
    const days = this.parseWorkingDays(template.workingDays);
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return days.map(d => dayNames[d]).join(', ');
  }

  getStatusSeverity(status: string): string {
    return status === 'Active' ? 'success' : 'secondary';
  }

  getScopeLabel(template: ShiftTemplate): string {
    return template.workspaceId ? 'Workspace' : 'Global';
  }
}

