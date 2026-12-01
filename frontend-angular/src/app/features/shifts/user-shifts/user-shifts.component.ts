import { Component, OnInit, signal, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { DropdownModule } from 'primeng/dropdown';
import { CalendarModule } from 'primeng/calendar';
import { TagModule } from 'primeng/tag';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { ToastModule } from 'primeng/toast';
import { MessageModule } from 'primeng/message';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { RouterLink } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ShiftService, UserShift, ShiftTemplate, CreateUserShiftDto, UpdateUserShiftDto } from '../../../core/services/shift.service';
import { UserService, User } from '../../../core/services/user.service';
import { WorkspaceStateService } from '../../../core/services/workspace-state.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-user-shifts',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    ButtonModule,
    TableModule,
    DialogModule,
    InputTextModule,
    DropdownModule,
    CalendarModule,
    TagModule,
    ProgressSpinnerModule,
    ToastModule,
    MessageModule,
    ConfirmDialogModule
  ],
  providers: [ConfirmationService, MessageService],
  templateUrl: './user-shifts.component.html',
  styleUrl: './user-shifts.component.scss'
})
export class UserShiftsComponent implements OnInit {
  userShifts = signal<UserShift[]>([]);
  loading = signal(false);
  error = signal('');

  // Modal state
  showModal = signal(false);
  isEditing = signal(false);
  currentUserShiftId = signal<number | null>(null);

  // Form fields
  selectedUserId: number | null = null;
  selectedShiftTemplateId: number | null = null;
  startDate: Date | null = null;
  endDate: Date | null = null;
  overrideStartTime = '';
  overrideEndTime = '';

  // Data
  users = signal<User[]>([]);
  shiftTemplates = signal<ShiftTemplate[]>([]);
  // Always the active workspace (set by the effect below, or from the edited assignment), as in the production
  // bundle (chunk-3O3ECTR5.js). The workspace list, page filter and modal field of Old were removed on 2026-12-01.
  selectedWorkspaceId: number | null = null;

  // Options
  userOptions: any[] = [];
  shiftTemplateOptions: any[] = [];

  private confirmationService = inject(ConfirmationService);
  private messageService = inject(MessageService);

  constructor(
    private shiftService: ShiftService,
    private userService: UserService,
    public workspaceStateService: WorkspaceStateService, // public: the template reads activeWorkspaceIsOwner()
    private authService: AuthService
  ) {
    effect(() => {
      const workspaceId = this.workspaceStateService.activeWorkspaceId();
      if (workspaceId) {
        this.selectedWorkspaceId = workspaceId;
        this.loadUserShifts();
        this.loadShiftTemplates();
      }
    });
  }

  ngOnInit(): void {
    // Bundle: only the users; templates and assignments load from the effect when the active workspace is set
    this.loadUsers();
  }

  loadUsers(): void {
    this.userService.getAllUsers().subscribe({
      next: (users) => {
        console.log('[UserShifts] Users loaded:', users);
        this.users.set(users || []);
        this.userOptions = (users || []).map(u => ({ label: u.userName, value: u.id }));
        console.log('[UserShifts] User options:', this.userOptions);
      },
      error: (err) => {
        console.error('[UserShifts] Error loading users:', err);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to load users'
        });
        // Set empty arrays to prevent errors
        this.users.set([]);
        this.userOptions = [];
      }
    });
  }

  loadShiftTemplates(): void {
    if (!this.selectedWorkspaceId) return;
    
    this.shiftService.getShiftTemplates(this.selectedWorkspaceId).subscribe({
      next: (templates) => {
        this.shiftTemplates.set(templates);
        this.shiftTemplateOptions = templates.map(t => ({ 
          label: `${t.shiftName} (${t.startTime} - ${t.endTime})`, 
          value: t.id 
        }));
      },
      error: (err) => {
        console.error('Error loading shift templates:', err);
      }
    });
  }

  loadUserShifts(): void {
    if (!this.selectedWorkspaceId) {
      console.log('[UserShifts] No workspace selected, skipping load');
      return;
    }
    
    console.log('[UserShifts] Loading user shifts for workspace:', this.selectedWorkspaceId);
    this.loading.set(true);
    this.error.set('');

    this.shiftService.getUserShifts(this.selectedWorkspaceId).subscribe({
      next: (shifts) => {
        console.log('[UserShifts] User shifts loaded:', shifts);
        this.userShifts.set(shifts || []);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('[UserShifts] Error loading user shifts:', err);
        this.error.set(err.error?.message || 'Failed to load user shifts');
        this.loading.set(false);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to load user shifts'
        });
        // Set empty array to prevent errors
        this.userShifts.set([]);
      }
    });
  }

  openAddModal(): void {
    if (!this.selectedWorkspaceId) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Warning',
        detail: 'Please select a workspace first'
      });
      return;
    }

    this.isEditing.set(false);
    this.currentUserShiftId.set(null);
    this.resetForm();
    this.showModal.set(true);
  }

  openEditModal(userShift: UserShift): void {
    this.isEditing.set(true);
    this.currentUserShiftId.set(userShift.id);
    this.selectedUserId = userShift.userId;
    this.selectedShiftTemplateId = userShift.shiftTemplateId;
    this.startDate = new Date(userShift.startDate);
    this.endDate = userShift.endDate ? new Date(userShift.endDate) : null;
    this.overrideStartTime = userShift.overrideStartTime || '';
    this.overrideEndTime = userShift.overrideEndTime || '';
    this.selectedWorkspaceId = userShift.workspaceId;
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.resetForm();
    this.error.set('');
  }

  resetForm(): void {
    this.selectedUserId = null;
    this.selectedShiftTemplateId = null;
    this.startDate = null;
    this.endDate = null;
    this.overrideStartTime = '';
    this.overrideEndTime = '';
  }

  onSubmit(): void {
    if (!this.selectedWorkspaceId || !this.selectedUserId || !this.selectedShiftTemplateId || !this.startDate) {
      this.error.set('Please fill in all required fields');
      return;
    }

    this.loading.set(true);
    this.error.set('');

    if (this.isEditing() && this.currentUserShiftId()) {
      const updateData: UpdateUserShiftDto = {
        shiftTemplateId: this.selectedShiftTemplateId,
        startDate: this.startDate.toISOString(),
        endDate: this.endDate ? this.endDate.toISOString() : undefined,
        overrideStartTime: this.overrideStartTime || undefined,
        overrideEndTime: this.overrideEndTime || undefined,
      };

      this.shiftService.updateUserShift(this.currentUserShiftId()!, updateData).subscribe({
        next: () => {
          this.messageService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'User shift updated successfully'
          });
          this.closeModal();
          this.loadUserShifts();
        },
        error: (err) => {
          const errorMessage = err.error?.message || 'Failed to update user shift';
          this.error.set(errorMessage);
          this.loading.set(false);
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: errorMessage,
            life: 5000
          });
        }
      });
    } else {
      const createData: CreateUserShiftDto = {
        workspaceId: this.selectedWorkspaceId!,
        userId: this.selectedUserId!,
        shiftTemplateId: this.selectedShiftTemplateId!,
        startDate: this.startDate!.toISOString(),
        endDate: this.endDate ? this.endDate.toISOString() : undefined,
        overrideStartTime: this.overrideStartTime || undefined,
        overrideEndTime: this.overrideEndTime || undefined,
      };

      this.shiftService.createUserShift(createData).subscribe({
        next: () => {
          this.messageService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Shift assigned to user successfully'
          });
          this.closeModal();
          this.loadUserShifts();
        },
        error: (err) => {
          const errorMessage = err.error?.message || 'Failed to assign shift';
          this.error.set(errorMessage);
          this.loading.set(false);
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: errorMessage,
            life: 5000
          });
        }
      });
    }
  }

  deleteUserShift(userShift: UserShift): void {
    const userName = userShift.user?.userName || 'User';
    const shiftName = userShift.shiftTemplate?.shiftName || 'Shift';

    this.confirmationService.confirm({
      message: `Are you sure you want to remove the shift assignment for "${userName}"?`,
      header: 'Confirm Delete',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.shiftService.deleteUserShift(userShift.id).subscribe({
          next: () => {
            this.messageService.add({
              severity: 'success',
              summary: 'Success',
              detail: 'User shift assignment removed successfully'
            });
            this.loadUserShifts();
          },
          error: (err) => {
            this.messageService.add({
              severity: 'error',
              summary: 'Error',
              detail: err.error?.message || 'Failed to remove shift assignment'
            });
          }
        });
      }
    });
  }

  getUserName(userId: number): string {
    // First try to get from the userShift object if available
    const userShift = this.userShifts().find(us => us.userId === userId);
    if (userShift?.user?.userName) {
      return userShift.user.userName;
    }
    
    // Fallback to users list
    const user = this.users().find(u => u.id === userId);
    return user?.userName || `User ${userId}`;
  }

  getShiftName(templateId: number): string {
    const template = this.shiftTemplates().find(t => t.id === templateId);
    return template?.shiftName || `Template ${templateId}`;
  }

  getEffectiveTime(userShift: UserShift): string {
    const start = userShift.overrideStartTime || userShift.shiftTemplate?.startTime || '';
    const end = userShift.overrideEndTime || userShift.shiftTemplate?.endTime || '';
    return start && end ? `${start} - ${end}` : 'N/A';
  }

  formatDate(date: string | Date): string {
    if (!date) return 'Ongoing';
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleDateString();
  }

  getStatusSeverity(status: string): string {
    return status === 'Active' ? 'success' : 'secondary';
  }
}

