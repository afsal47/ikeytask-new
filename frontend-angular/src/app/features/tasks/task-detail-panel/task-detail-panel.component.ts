import { Component, Input, Output, EventEmitter, OnInit, AfterViewInit, OnDestroy, signal, effect, computed, ViewChild, ElementRef, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NzMessageModule, NzMessageService } from 'ng-zorro-antd/message';
import { NzNotificationModule, NzNotificationService } from 'ng-zorro-antd/notification';
import { HttpClient } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import { TaskService, Task, TimeLog, CreateTimeLogDto } from '../../../core/services/task.service';
import { AttachmentService, TaskAttachment } from '../../../core/services/attachment.service';
import { UserService, User } from '../../../core/services/user.service';
import { TypesService, ProjectTaskType } from '../../../core/services/types.service';
import { AuthService } from '../../../core/services/auth.service';
import { TimerService } from '../../../core/services/timer.service';
import { PermissionService } from '../../../core/services/permission.service';
import { environment } from '../../../../environments/environment';
import { 
  TASK_STATUS_OPTIONS, 
  TASK_PRIORITY_OPTIONS, 
  ESTIMATED_TIME_OPTIONS,
  StatusOption,
  PriorityOption,
  TimeOption
} from '../../../core/constants/task.constants';

@Component({
  selector: 'app-task-detail-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, NzMessageModule, NzNotificationModule],
  templateUrl: './task-detail-panel.component.html',
  styleUrl: './task-detail-panel.component.scss',
  providers: [NzMessageService, NzNotificationService]
})
export class TaskDetailPanelComponent implements OnInit, AfterViewInit, OnDestroy {
  @Input() taskId!: number;
  @Output() close = new EventEmitter<void>();
  @Output() taskUpdated = new EventEmitter<Task>();
  @ViewChild('attachFileInput') attachFileInput!: ElementRef<HTMLInputElement>;
  @ViewChild('assigneeSelect') assigneeSelect!: ElementRef<HTMLSelectElement>;

  task = signal<Task | null>(null);
  loading = signal(true);
  attachments = signal<TaskAttachment[]>([]);
  uploadingAttachment = signal(false);
  showImagePreview = false;
  previewImageSrc = '';
  imageUrls = signal<Map<number, string>>(new Map());
  private http = inject(HttpClient);
  
  // Dropdown states
  showStatusDropdown = signal(false);
  showTypeDropdown = signal(false);
  showPriorityDropdown = signal(false);
  showEstimatedTimeDropdown = signal(false);
  
  // Data for dropdowns
  users = signal<User[]>([]);
  taskTypes = signal<ProjectTaskType[]>([]);
  
  // Computed signal for available users (always includes assignee first)
  availableUsers = computed(() => {
    const task = this.task();
    const users = this.users();
    
    // If there's an assignee from task, ensure it's in the list and first
    if (task?.assignee && task.assignedTo) {
      const assigneeUser: User = {
        id: task.assignee.id,
        userName: task.assignee.userName,
        email: task.assignee.email,
        status: 'Active',
        createdDate: new Date().toISOString()
      };
      
      // Remove assignee from users list if it exists (to avoid duplicates)
      const otherUsers = users.filter(u => u.id !== assigneeUser.id);
      
      // Return assignee first, then other users
      return [assigneeUser, ...otherUsers];
    }
    
    return users;
  });
  
  // Use shared constants for consistency across the application
  statusOptions: StatusOption[] = TASK_STATUS_OPTIONS;
  priorityOptions: PriorityOption[] = TASK_PRIORITY_OPTIONS;
  estimatedTimeOptions: TimeOption[] = ESTIMATED_TIME_OPTIONS;

  // Time tracking
  timeLogs = signal<TimeLog[]>([]);
  isTimerRunning = signal(false);
  timerStartTime: Date | null = null;
  currentTimerSeconds = signal(0);
  timerInterval: any;
  showLogTimeModal = signal(false);
  manualTimeLog = {
    hours: 0,
    minutes: 0,
    description: '',
    logDate: new Date().toISOString().split('T')[0]
  };

  // Comments and History
  comments = signal<any[]>([]);
  history = signal<any[]>([]);
  newCommentText = signal<string>('');
  sendingComment = signal(false);
  activityView = signal<'all' | 'comments' | 'history'>('comments'); // bundle default
  
  // Timer switch notification
  showTimerSwitchButton = signal(false);
  pendingTimerSwitch: { taskId: number; taskCode: string; taskTitle: string } | null = null;

  // Permission and assignment checks
  hasEditPermission = signal(false);
  isAssignedUser = signal(false);
  canEditFields = signal(false);

  private message = inject(NzMessageService);
  private notification = inject(NzNotificationService);

  constructor(
    private taskService: TaskService,
    private attachmentService: AttachmentService,
    private userService: UserService,
    private typesService: TypesService,
    private authService: AuthService,
    private timerService: TimerService,
    private permissionService: PermissionService,
    private cdr: ChangeDetectorRef
  ) {
    // Check if user has tasks.edit permission
    this.permissionService.hasPermission('tasks.edit').subscribe(hasPermission => {
      this.hasEditPermission.set(hasPermission);
      this.updateCanEditFields();
    });

    // Effect to ensure assignee is always preserved in users list
    // But only update if assignee is missing, to avoid unnecessary re-renders
    effect(() => {
      const task = this.task();
      const users = this.users();
      
      if (task?.assignee && task.assignedTo) {
        const assigneeId = task.assignedTo;
        const assigneeInList = users.find(u => u.id === assigneeId);
        
        // Only update if assignee is completely missing (not just not first)
        // This prevents unnecessary re-renders that clear the select value
        if (!assigneeInList) {
          const assigneeUser: User = {
            id: task.assignee.id,
            userName: task.assignee.userName,
            email: task.assignee.email,
            status: 'Active',
            createdDate: new Date().toISOString()
          };
          
          const otherUsers = users.filter(u => u.id !== assigneeId);
          // Use setTimeout to batch the update and prevent clearing select value
          setTimeout(() => {
            this.users.set([assigneeUser, ...otherUsers]);
            // Update select after a delay to ensure DOM is ready
            setTimeout(() => {
              this.updateAssigneeSelect();
            }, 100);
          }, 0);
        }
      }
    });
  }

  ngOnInit(): void {
    if (this.taskId) {
      this.loadTask();
      this.loadAttachments();
      // Load users after task loads so we can use assignee from task response as fallback
      // This is optional - if user doesn't have users.view permission, assignee from task will be shown
      this.loadTaskTypes();
      this.loadTimeLogs();
      this.loadComments();
      this.loadHistory();
      this.restoreTimerState();
    }
    
    // Add click listeners for images after content loads
    setTimeout(() => {
      this.addImageClickListeners();
    }, 1000);
  }

  ngAfterViewInit(): void {
    // Add click listeners for images after view initializes
    setTimeout(() => {
      this.addImageClickListeners();
    }, 500);
    
    // Ensure assignee select is properly bound after view initializes
    this.updateAssigneeSelect();
  }

  loadTask(): void {
    this.loading.set(true);
    this.taskService.getById(this.taskId).subscribe({
      next: (task) => {
        this.task.set(task);
        this.loading.set(false);
        
        // Check if current user is assigned to this task
        const currentUser = this.authService.getCurrentUser();
        if (currentUser && task.assignedTo === currentUser.id) {
          this.isAssignedUser.set(true);
        } else {
          this.isAssignedUser.set(false);
        }
        this.updateCanEditFields();
        
        // Update comments from task data
        if (task.comments) {
          this.comments.set(task.comments);
        }
        
        // Initialize users array with assignee from task response
        // This allows the dropdown to show the current assignee even if loadUsers() fails
        // CRITICAL: This must happen BEFORE loadUsers() to prevent the assignee from disappearing
        if (task.assignee && task.assignedTo) {
          // Map assignee to User interface (assignee from API may not have all User fields)
          const assigneeUser: User = {
            id: task.assignee.id,
            userName: task.assignee.userName,
            email: task.assignee.email,
            status: 'Active', // Match API format (capital A)
            createdDate: new Date().toISOString() // Default value since assignee object doesn't include createdDate
          };
          
          // Always add assignee to users list immediately (synchronously) to ensure select can bind
          // Put it FIRST in the list to ensure it's always available
          const existingUsers = this.users();
          const assigneeExists = existingUsers.find(u => u.id === assigneeUser.id);
          if (!assigneeExists) {
            // Remove any existing assignee first, then add it at the beginning
            const usersWithoutAssignee = existingUsers.filter(u => u.id !== assigneeUser.id);
            this.users.set([assigneeUser, ...usersWithoutAssignee]);
            console.log('[TaskDetailPanel] Assignee added to users list:', assigneeUser);
            // Force change detection to update the select
            this.cdr.detectChanges();
          } else {
            // Ensure assignee is first even if it already exists
            const usersWithoutAssignee = existingUsers.filter(u => u.id !== assigneeUser.id);
            this.users.set([assigneeUser, ...usersWithoutAssignee]);
            console.log('[TaskDetailPanel] Assignee moved to first position in users list');
            this.cdr.detectChanges();
          }
        }
        
        console.log('[TaskDetailPanel] Task loaded:', task);
        console.log('[TaskDetailPanel] AssignedTo:', task.assignedTo);
        console.log('[TaskDetailPanel] Assignee:', task.assignee);
        console.log('[TaskDetailPanel] Users list:', this.users());
        
        // CRITICAL: Ensure assignee select is properly bound FIRST
        // Do this immediately to set the value before any other operations
        setTimeout(() => {
          this.updateAssigneeSelect();
        }, 100);
        
        // DON'T automatically load all users - this causes the assignee to disappear
        // Only load users when user actually opens the dropdown to change assignee
        // This prevents the "glimpse" issue
        // Users will be loaded on-demand when needed
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  loadAttachments(): void {
    this.attachmentService.getTaskAttachments(this.taskId).subscribe({
      next: (attachments) => {
        this.attachments.set(attachments);
      },
      error: (err) => {
        console.error('Error loading attachments:', err);
      }
    });
  }

  closePanel(): void {
    this.close.emit();
  }

  getUserInitials(userName?: string): string {
    if (!userName) return 'ME';
    
    const names = userName.trim().split(/\s+/);
    if (names.length >= 2) {
      return (names[0][0] + names[names.length - 1][0]).toUpperCase();
    }
    return userName.substring(0, 2).toUpperCase();
  }

  formatHours(hours: number | null | undefined): string {
    if (!hours && hours !== 0) return '0h';
    return `${hours}h`;
  }

  formatTimeTracking(): string {
    const estimated = this.task()?.estimatedHours || 0;
    const actual = this.task()?.actualHours || 0;
    return `${estimated}h (spent ${actual}h)`;
  }

  formatDueDate(date: string | null | undefined): string {
    if (!date) return 'No due date';
    const d = new Date(date);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  toggleSubtask(subtask: any): void {
    if (!this.task()) return;
    
    // Update subtask completion status
    const updatedSubtasks = this.task()!.subtasks?.map(st => 
      st.id === subtask.id 
        ? { ...st, isCompleted: !st.isCompleted }
        : st
    ) || [];

    // Update task with new subtasks
    this.taskService.update(this.taskId, { 
      subtasks: updatedSubtasks.map(st => ({
        name: st.name,
        isCompleted: st.isCompleted,
        displayOrder: st.displayOrder
      }))
    }).subscribe({
      next: () => {
        // Reload task to get updated data
        this.loadTask();
      },
      error: (err) => {
        console.error('Error updating subtask:', err);
      }
    });
  }

  openAttachFileDialog(): void {
    this.attachFileInput?.nativeElement.click();
  }

  onAttachmentFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      this.uploadingAttachment.set(true);

      this.attachmentService.uploadAttachment(this.taskId, file).subscribe({
        next: () => {
          this.uploadingAttachment.set(false);
          this.loadAttachments();
          input.value = ''; // Reset input
        },
        error: (err) => {
          console.error('Error uploading attachment:', err);
          this.uploadingAttachment.set(false);
          input.value = ''; // Reset input
        }
      });
    }
  }

  downloadAttachment(attachment: TaskAttachment): void {
    this.attachmentService.downloadAttachment(attachment.id, attachment.originalName);
  }

  deleteAttachment(attachmentId: number): void {
    if (confirm('Are you sure you want to delete this attachment?')) {
      this.attachmentService.deleteAttachment(attachmentId).subscribe({
        next: () => {
          this.loadAttachments();
        },
        error: (err) => {
          console.error('Error deleting attachment:', err);
        }
      });
    }
  }

  formatFileSize(bytes: number): string {
    return this.attachmentService.formatFileSize(bytes);
  }

  getFileIcon(mimeType: string): string {
    return this.attachmentService.getFileIcon(mimeType);
  }

  formatDate(date: Date | string | null | undefined): string {
    if (!date) return '';
    const d = new Date(date);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  addImageClickListeners(): void {
    const descriptionElements = document.querySelectorAll('.description-text img');
    descriptionElements.forEach((img: Element) => {
      const htmlImg = img as HTMLImageElement;
      htmlImg.style.cursor = 'pointer';
      htmlImg.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.openImagePreview(htmlImg.src);
      });
    });
  }

  openImagePreview(src: string): void {
    this.previewImageSrc = src;
    this.showImagePreview = true;
  }

  closeImagePreview(): void {
    this.showImagePreview = false;
    this.previewImageSrc = '';
  }

  isImageFile(mimeType: string): boolean {
    return mimeType.startsWith('image/');
  }

  getAttachmentImageUrl(attachmentId: number): string {
    const urls = this.imageUrls();
    
    // Return cached URL if available
    if (urls.has(attachmentId)) {
      return urls.get(attachmentId)!;
    }

    // Use HttpClient to fetch image with proper auth interceptor
    const url = `${environment.apiUrl}/tasks/attachments/${attachmentId}/download`;
    
    // Use HttpClient with blob response type
    this.http.get(url, { responseType: 'blob' }).subscribe({
      next: (blob) => {
        const blobUrl = URL.createObjectURL(blob);
        const newUrls = new Map(this.imageUrls());
        newUrls.set(attachmentId, blobUrl);
        this.imageUrls.set(newUrls);
      },
      error: (error) => {
        console.error('Error loading image:', error);
      }
    });

    // Return placeholder initially
    return '';
  }

  viewAttachmentImage(attachmentId: number): void {
    const imageUrl = this.imageUrls().get(attachmentId);
    if (imageUrl) {
      this.openImagePreview(imageUrl);
    }
  }

  private usersLoaded = false;

  loadUsersIfNeeded(): void {
    // Only load users once, when user actually interacts with the dropdown
    if (!this.usersLoaded && this.hasEditPermission()) {
      this.usersLoaded = true;
      this.loadUsers();
    }
  }

  loadUsers(): void {
    // Try to load all users for the assignee dropdown
    // If user doesn't have users.view permission, this will fail gracefully
    // The assignee from task response will still be shown
    this.userService.getAllUsers().subscribe({
      next: (users: User[]) => {
        console.log('[TaskDetailPanel] All users loaded:', users);
        
        const task = this.task();
        const assigneeId = task?.assignedTo;
        
        // Get assignee user first (from task or existing users list)
        let assigneeUser: User | undefined;
        if (task?.assignee) {
          assigneeUser = {
            id: task.assignee.id,
            userName: task.assignee.userName,
            email: task.assignee.email,
            status: 'Active', // Match API format
            createdDate: new Date().toISOString()
          };
        } else {
          // Try to find assignee in existing users list
          const existingUsers = this.users();
          assigneeUser = existingUsers.find(u => u.id === assigneeId);
        }
        
        // Build merged list: assignee first, then other users (excluding assignee)
        const mergedUsers: User[] = [];
        
        // Add assignee first if it exists
        if (assigneeUser) {
          mergedUsers.push(assigneeUser);
        }
        
        // Add all other users (excluding assignee to avoid duplicates)
        users.forEach(user => {
          if (user.id !== assigneeId && !mergedUsers.find(u => u.id === user.id)) {
            mergedUsers.push(user);
          }
        });
        
        // Also add any existing users that aren't in the new list (excluding assignee)
        const existingUsers = this.users();
        existingUsers.forEach(user => {
          if (user.id !== assigneeId && !mergedUsers.find(u => u.id === user.id)) {
            mergedUsers.push(user);
          }
        });
        
        console.log('[TaskDetailPanel] Merged users list (assignee first):', mergedUsers);
        console.log('[TaskDetailPanel] Assignee ID:', assigneeId);
        console.log('[TaskDetailPanel] Assignee in list:', mergedUsers.find(u => u.id === assigneeId));
        
        // CRITICAL: Only update users list if assignee is preserved
        // Use a flag to prevent clearing the select value
        const currentSelectValue = this.assigneeSelect?.nativeElement?.value;
        
        // Update users list
        this.users.set(mergedUsers);
        
        // Immediately restore select value if it was set
        if (currentSelectValue && this.assigneeSelect?.nativeElement) {
          // Use setTimeout to ensure DOM is updated, then restore value
          setTimeout(() => {
            if (this.assigneeSelect?.nativeElement) {
              const selectElement = this.assigneeSelect.nativeElement;
              // Check if the value still exists in options
              const optionExists = Array.from(selectElement.options).some(opt => opt.value === currentSelectValue);
              if (optionExists && selectElement.value !== currentSelectValue) {
                selectElement.value = currentSelectValue;
                selectElement.dispatchEvent(new Event('change', { bubbles: true }));
              }
            }
          }, 0);
        }
        
        // Force change detection to update the select
        this.cdr.detectChanges();
        
        // Ensure assignee select is properly bound when users are loaded
        // Use setTimeout to ensure the DOM has updated
        setTimeout(() => {
          this.updateAssigneeSelect();
        }, 150);
      },
      error: (err: any) => {
        // Silently fail - user doesn't have users.view permission
        // The assignee from task response will still be displayed
        console.log('[TaskDetailPanel] Could not load all users (permission required: users.view). Using assignee from task response.');
        // Ensure assignee is still in the list
        const task = this.task();
        if (task?.assignee) {
          const assigneeUser: User = {
            id: task.assignee.id,
            userName: task.assignee.userName,
            email: task.assignee.email,
            status: 'Active', // Match API format
            createdDate: new Date().toISOString()
          };
          const currentUsers = this.users();
          if (currentUsers.length === 0 || !currentUsers.find(u => u.id === assigneeUser.id)) {
            this.users.set([assigneeUser, ...currentUsers]);
            this.updateAssigneeSelect();
          }
        }
      }
    });
  }

  isAssigneeNotInUsersList(): boolean {
    const task = this.task();
    const users = this.users();
    
    if (!task?.assignee) {
      return false;
    }
    
    return !users.find(u => u.id === task.assignee?.id);
  }

  getSelectedAssigneeName(): string {
    const task = this.task();
    if (!task?.assignedTo) {
      return '';
    }
    
    // First check if assignee is in users list
    const users = this.users();
    const user = users.find(u => u.id === task.assignedTo);
    if (user) {
      return user.userName;
    }
    
    // Fallback to assignee from task
    if (task.assignee && task.assignee.id === task.assignedTo) {
      return task.assignee.userName || 'Unknown User';
    }
    
    return '';
  }

  // Keep this method for backward compatibility, but use availableUsers computed signal in template
  getAllAvailableUsers(): User[] {
    return this.availableUsers();
  }

  private updateAssigneeSelect(): void {
    // Use setTimeout to ensure DOM is updated and ViewChild is available
    setTimeout(() => {
      const task = this.task();
      if (!task || !task.assignedTo) {
        return;
      }
      
      // Use availableUsers computed signal to ensure assignee is included
      const availableUsers = this.availableUsers();
      const assignedUser = availableUsers.find(u => u.id === task.assignedTo);
      
      console.log('[TaskDetailPanel] updateAssigneeSelect - task:', task);
      console.log('[TaskDetailPanel] updateAssigneeSelect - assignedTo:', task.assignedTo);
      console.log('[TaskDetailPanel] updateAssigneeSelect - availableUsers count:', availableUsers.length);
      console.log('[TaskDetailPanel] updateAssigneeSelect - assignedUser found:', assignedUser);
      
      if (assignedUser) {
        // Also manually set the value as a fallback - do this BEFORE change detection
        if (this.assigneeSelect?.nativeElement) {
          const selectElement = this.assigneeSelect.nativeElement;
          const expectedValue = task.assignedTo.toString();
          
          // Check if the option exists before setting value
          const optionExists = Array.from(selectElement.options).some(opt => opt.value === expectedValue);
          
          if (optionExists) {
            // Set value immediately
            selectElement.value = expectedValue;
            
            console.log('[TaskDetailPanel] Setting select value to:', expectedValue);
            console.log('[TaskDetailPanel] Current select value:', selectElement.value);
            console.log('[TaskDetailPanel] Available options:', Array.from(selectElement.options).map(opt => ({ value: opt.value, text: opt.text })));
            
            // Use requestAnimationFrame to ensure DOM is ready, then trigger change
            requestAnimationFrame(() => {
              if (this.assigneeSelect?.nativeElement) {
                const el = this.assigneeSelect.nativeElement;
                // Verify value is still set
                if (el.value !== expectedValue) {
                  el.value = expectedValue;
                }
                // Trigger change event to ensure ngModel updates
                el.dispatchEvent(new Event('change', { bubbles: true }));
                this.cdr.detectChanges();
                
                console.log('[TaskDetailPanel] Select value after update:', el.value);
                console.log('[TaskDetailPanel] Selected option text:', el.options[el.selectedIndex]?.text);
              }
            });
          } else {
            console.warn('[TaskDetailPanel] Option not found in select, waiting for options to be available...');
            // Retry after a short delay if option doesn't exist yet
            setTimeout(() => {
              this.updateAssigneeSelect();
            }, 100);
          }
        } else {
          console.warn('[TaskDetailPanel] assigneeSelect ViewChild not available, retrying...');
          // Retry after a short delay if ViewChild not available
          setTimeout(() => {
            this.updateAssigneeSelect();
          }, 100);
        }
        
        // Force change detection AFTER setting the value
        this.cdr.detectChanges();
      } else {
        console.warn('[TaskDetailPanel] Assigned user not found in available users list:', task.assignedTo);
        console.warn('[TaskDetailPanel] Available users:', availableUsers.map(u => ({ id: u.id, userName: u.userName })));
      }
    }, 50);
  }

  loadTaskTypes(): void {
    const projectId = this.task()?.projectId;
    if (projectId) {
      this.typesService.getProjectTaskTypes(projectId).subscribe({
        next: (types: ProjectTaskType[]) => {
          this.taskTypes.set(types);
        },
        error: (err: any) => {
          console.error('Error loading task types:', err);
        }
      });
    }
  }

  closeAllDropdowns(): void {
    this.showStatusDropdown.set(false);
    this.showTypeDropdown.set(false);
    this.showPriorityDropdown.set(false);
    this.showEstimatedTimeDropdown.set(false);
  }

  toggleStatusDropdown(): void {
    if (!this.canEditFields()) return;
    const newState = !this.showStatusDropdown();
    this.closeAllDropdowns();
    this.showStatusDropdown.set(newState);
  }

  toggleTypeDropdown(): void {
    if (!this.hasEditPermission()) return; // Only users with edit permission can change type
    const newState = !this.showTypeDropdown();
    this.closeAllDropdowns();
    this.showTypeDropdown.set(newState);
    if (newState && !this.taskTypes().length) {
      this.loadTaskTypes();
    }
  }

  togglePriorityDropdown(): void {
    if (!this.hasEditPermission()) return; // Only users with edit permission can change priority
    const newState = !this.showPriorityDropdown();
    this.closeAllDropdowns();
    this.showPriorityDropdown.set(newState);
  }

  toggleEstimatedTimeDropdown(): void {
    if (!this.hasEditPermission()) return; // Only users with edit permission can change estimated time
    const newState = !this.showEstimatedTimeDropdown();
    this.closeAllDropdowns();
    this.showEstimatedTimeDropdown.set(newState);
  }

  selectStatus(status: string): void {
    if (!this.canEditFields()) return;
    
    // If user has tasks.edit permission, use the general update endpoint
    // If user is assigned but doesn't have tasks.edit, use the status-specific endpoint
    if (this.hasEditPermission()) {
      this.updateTask({ status });
    } else if (this.isAssignedUser()) {
      // Assigned user without tasks.edit permission - use status endpoint
      this.updateTaskStatus(status);
    }
    this.closeAllDropdowns();
  }

  updateTaskStatus(status: string): void {
    this.taskService.updateStatus(this.taskId, { status: status as any }).subscribe({
      next: (updatedTask: Task) => {
        console.log('Task status updated successfully:', updatedTask);
        this.task.set(updatedTask);
        // Reload history to show the change
        setTimeout(() => {
          this.loadHistory();
        }, 300);
        // Emit event to notify parent component to refresh the task list
        this.taskUpdated.emit(updatedTask);
      },
      error: (err: any) => {
        console.error('Error updating task status:', err);
        this.showToastNotification('Failed to update task status', 'error');
      }
    });
  }

  selectType(typeName: string): void {
    if (!this.hasEditPermission()) return;
    this.updateTask({ taskType: typeName });
    this.closeAllDropdowns();
  }

  selectPriority(priority: string): void {
    if (!this.hasEditPermission()) return;
    this.updateTask({ priority });
    this.closeAllDropdowns();
  }

  selectEstimatedTime(hours: number): void {
    if (!this.hasEditPermission()) return;
    this.updateTask({ estimatedHours: hours });
    this.closeAllDropdowns();
  }

  onAssigneeChange(userId: number): void {
    if (!this.hasEditPermission()) return; // Only users with edit permission can change assignee
    this.updateTask({ assignedTo: userId });
  }

  updateCanEditFields(): void {
    // User can edit if they have tasks.edit permission OR if they're assigned to the task
    this.canEditFields.set(this.hasEditPermission() || this.isAssignedUser());
  }

  updateTask(updates: Partial<Task>): void {
    console.log('=== FRONTEND UPDATE DEBUG ===');
    console.log('Updating task with:', updates);
    this.taskService.update(this.taskId, updates).subscribe({
      next: (updatedTask: Task) => {
        console.log('Task updated successfully:', updatedTask);
        this.task.set(updatedTask);
        // Reload history to show the change (with small delay to ensure backend transaction completes)
        console.log('Scheduling history reload in 300ms...');
        setTimeout(() => {
          console.log('Loading history now...');
          this.loadHistory();
        }, 300);
        // Emit event to notify parent component to refresh the task list
        this.taskUpdated.emit(updatedTask);
      },
      error: (err: any) => {
        console.error('Error updating task:', err);
      }
    });
  }

  getSelectedStatusOption() {
    const status = this.task()?.status || 'Scheduled';
    return this.statusOptions.find(opt => opt.value === status) || this.statusOptions[0];
  }

  getSelectedPriorityOption() {
    const priority = this.task()?.priority || 'None';
    return this.priorityOptions.find(opt => opt.value === priority) || this.priorityOptions[0];
  }

  getSelectedType() {
    const typeName = this.task()?.taskType;
    const type = this.taskTypes().find(t => t.name === typeName);
    return type || { name: typeName || 'Operational', colorCode: '#3b82f6' };
  }

  getFormattedEstimatedTime(): string {
    const hours = this.task()?.estimatedHours;
    if (!hours) return 'Set estimated time';
    const option = this.estimatedTimeOptions.find(opt => opt.value === hours);
    return option ? option.label : `${hours}h`;
  }

  openDueDatePicker(): void {
    if (!this.hasEditPermission()) return; // Only users with edit permission can change due date
    const input = document.getElementById('dueDateInputPanel') as HTMLInputElement;
    if (input) {
      if (input.showPicker) {
        input.showPicker();
      } else {
        input.click();
      }
    }
  }

  onDueDateChange(event: Event): void {
    if (!this.hasEditPermission()) return;
    const input = event.target as HTMLInputElement;
    const newDate = input.value;
    if (newDate) {
      this.updateTask({ dueDate: newDate });
    }
  }

  clearDueDate(event: Event): void {
    if (!this.hasEditPermission()) return;
    event.stopPropagation();
    this.updateTask({ dueDate: null as any });
  }

  getFormattedDueDateForInput(): string {
    const date = this.task()?.dueDate;
    if (!date) return '';
    const d = new Date(date);
    return d.toISOString().split('T')[0];
  }

  formatStartDate(date: string | null | undefined): string {
    if (!date) return 'No start date';
    const d = new Date(date);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  openStartDatePicker(): void {
    if (this.isTimerRunning()) return; // Prevent opening when timer is running
    if (!this.hasEditPermission()) return; // Only users with edit permission can change start date
    
    const input = document.getElementById('startDateInputPanel') as HTMLInputElement;
    if (input) {
      if (input.showPicker) {
        input.showPicker();
      } else {
        input.click();
      }
    }
  }

  onStartDateChange(event: Event): void {
    if (this.isTimerRunning()) return; // Prevent changes when timer is running
    if (!this.hasEditPermission()) return;
    
    const input = event.target as HTMLInputElement;
    const newDate = input.value;
    if (newDate) {
      this.updateTask({ startDate: newDate });
    }
  }

  clearStartDate(event: Event): void {
    if (this.isTimerRunning()) return; // Prevent clearing when timer is running
    if (!this.hasEditPermission()) return;
    
    event.stopPropagation();
    this.updateTask({ startDate: null as any });
  }

  getFormattedStartDateForInput(): string {
    const date = this.task()?.startDate;
    if (!date) return '';
    const d = new Date(date);
    return d.toISOString().split('T')[0];
  }

  // Time Tracking Methods
  loadTimeLogs(): void {
    this.taskService.getTimeLogs(this.taskId).subscribe({
      next: (logs: TimeLog[]) => {
        this.timeLogs.set(logs);
      },
      error: (err: any) => {
        console.error('Error loading time logs:', err);
      }
    });
  }

  restoreTimerState(): void {
    // Check if timer is running for this task
    if (this.timerService.isTimerRunningForTask(this.taskId)) {
      const startTime = this.timerService.getTimerStartTime(this.taskId);
      if (startTime) {
        this.timerStartTime = startTime;
        this.isTimerRunning.set(true);
        
        // Calculate current elapsed time
        const now = new Date();
        const seconds = Math.floor((now.getTime() - startTime.getTime()) / 1000);
        this.currentTimerSeconds.set(seconds);
        
        // Start interval to keep updating
        this.timerInterval = setInterval(() => {
          if (this.timerStartTime) {
            const now = new Date();
            const seconds = Math.floor((now.getTime() - this.timerStartTime.getTime()) / 1000);
            this.currentTimerSeconds.set(seconds);
          }
        }, 1000);
      }
    }
  }

  startTimer(): void {
    // Check if another timer is already running for this user
    const activeTimer = this.timerService.getActiveTimer();
    if (activeTimer && activeTimer.taskId !== this.taskId) {
      // Show notification with option to switch timer
      const taskCodeDisplay = activeTimer.taskCode ? `[${activeTimer.taskCode}]` : `[#${activeTimer.taskId}]`;
      const taskDisplay = activeTimer.taskCode 
        ? `${activeTimer.taskCode} - ${activeTimer.taskTitle}`
        : `#${activeTimer.taskId} - ${activeTimer.taskTitle}`;
      
      // Store pending switch info
      const task = this.task();
      this.pendingTimerSwitch = {
        taskId: this.taskId,
        taskCode: task?.taskCode || '',
        taskTitle: task?.taskTitle || 'Task'
      };
      
      this.showTimerSwitchNotification(
        `Timer is already running for ${taskCodeDisplay} "${taskDisplay}".`,
        'warning'
      );
      return;
    }

    // Get task details for starting timer
    const task = this.task();
    const taskCode = task?.taskCode || '';
    const taskTitle = task?.taskTitle || 'Task';
    
    // Store in format: "TASK-001 - Task Name" for display in notifications
    const taskIdentifier = taskCode ? `${taskCode} - ${taskTitle}` : taskTitle;
    
    // Call backend API to start timer
    const description = `Timer session for ${taskIdentifier}`;
    this.taskService.startTimer(this.taskId, description).subscribe({
      next: (timeLog) => {
        // Backend timer started successfully
        const startTime = new Date(timeLog.startTime || new Date());
        
        // Update local timer service (for localStorage persistence)
        const success = this.timerService.startTimer(this.taskId, taskIdentifier, taskCode);
        if (!success) {
          console.warn('Failed to update local timer service');
        }

        // Update local state
        this.timerStartTime = startTime;
        this.isTimerRunning.set(true);
        this.currentTimerSeconds.set(0);
        
        // Start interval to update display
        this.timerInterval = setInterval(() => {
          if (this.timerStartTime) {
            const now = new Date();
            const seconds = Math.floor((now.getTime() - this.timerStartTime.getTime()) / 1000);
            this.currentTimerSeconds.set(seconds);
          }
        }, 1000);

        // Show success notification
        const displayName = taskCode ? `[${taskCode}] ${taskTitle}` : taskTitle;
        this.showToastNotification(`Timer started for ${displayName}`, 'success');
        
        // Refresh task data to get updated status (timer start may have changed status to "In Progress")
        this.loadTask();
      },
      error: (err: any) => {
        console.error('Error starting timer:', err);
        const errorMessage = err.error?.message || err.message || 'Failed to start timer';
        this.showToastNotification(errorMessage, 'error');
      }
    });
  }

  switchTimer(): void {
    if (!this.pendingTimerSwitch) return;

    const { taskId, taskCode, taskTitle } = this.pendingTimerSwitch;
    const taskIdentifier = taskCode ? `${taskCode} - ${taskTitle}` : taskTitle;
    
    // Stop current timer first
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    
    if (this.timerStartTime) {
      // Stop the current timer on backend
      const elapsedDisplay = this.formatTimerDisplay(this.currentTimerSeconds());
      const description = `Timer session: ${elapsedDisplay}`;
      
      this.taskService.stopTimer(this.taskId, description).subscribe({
        next: () => {
          // After stopping, start the new timer
          const newDescription = `Timer session for ${taskIdentifier}`;
          this.taskService.startTimer(taskId, newDescription).subscribe({
            next: (timeLog) => {
              // Backend timer started successfully
              const startTime = new Date(timeLog.startTime || new Date());
              
              // Update local timer service
              const success = this.timerService.startTimer(taskId, taskIdentifier, taskCode);
              if (!success) {
                console.warn('Failed to update local timer service');
              }

              // Update local state
              this.timerStartTime = startTime;
              this.isTimerRunning.set(true);
              this.currentTimerSeconds.set(0);
              
              // Update taskId if switching to different task
              if (taskId !== this.taskId) {
                // Note: This is a timer switch, but we're still viewing the original task
                // The timer is now running for a different task
              }
              
              // Start interval
              this.timerInterval = setInterval(() => {
                if (this.timerStartTime) {
                  const now = new Date();
                  const seconds = Math.floor((now.getTime() - this.timerStartTime.getTime()) / 1000);
                  this.currentTimerSeconds.set(seconds);
                }
              }, 1000);

              const displayName = taskCode ? `[${taskCode}] ${taskTitle}` : taskTitle;
              this.showToastNotification(`Timer switched to ${displayName}`, 'success');
              
              // Reload data
              this.loadTimeLogs();
              this.loadTask();
            },
            error: (err: any) => {
              console.error('Error starting new timer:', err);
              const errorMessage = err.error?.message || err.message || 'Failed to start new timer';
              this.showToastNotification(errorMessage, 'error');
            }
          });
        },
        error: (err: any) => {
          console.error('Error stopping current timer:', err);
          const errorMessage = err.error?.message || err.message || 'Failed to stop current timer';
          this.showToastNotification(errorMessage, 'error');
        }
      });
    }
    
    // Clear pending switch
    this.pendingTimerSwitch = null;
    this.showTimerSwitchButton.set(false);
  }

  cancelTimerSwitch(): void {
    this.pendingTimerSwitch = null;
    this.showTimerSwitchButton.set(false);
    this.hideToast();
  }

  stopTimer(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    
    if (!this.timerStartTime) {
      console.warn('stopTimer called but timerStartTime is null');
      // Still clear local state
      this.timerService.stopTimer();
      this.isTimerRunning.set(false);
      this.currentTimerSeconds.set(0);
      return;
    }

    // Calculate elapsed time for description
    const elapsedDisplay = this.formatTimerDisplay(this.currentTimerSeconds());
    const description = `Timer session: ${elapsedDisplay}`;
    
    // Call backend API to stop timer (backend handles duration calculation and task update)
    this.taskService.stopTimer(this.taskId, description).subscribe({
      next: (timeLog) => {
        console.log('Timer stopped successfully:', timeLog);
        
        // Reload time logs and task to get updated data
        this.loadTimeLogs();
        this.loadTask(); // Refresh actual hours
        
        // Clear timer in local service
        this.timerService.stopTimer();
        
        // Clear local state
        this.isTimerRunning.set(false);
        this.timerStartTime = null;
        this.currentTimerSeconds.set(0);
        
        // Show success notification
        this.showToastNotification('Time logged successfully', 'success');
      },
      error: (err: any) => {
        console.error('Error stopping timer:', err);
        const errorMessage = err.error?.message || err.message || 'Failed to stop timer';
        
        // Even if backend call fails, clear local state to prevent stuck timer
        this.timerService.stopTimer();
        this.isTimerRunning.set(false);
        this.timerStartTime = null;
        this.currentTimerSeconds.set(0);
        
        this.showToastNotification(errorMessage, 'error');
      }
    });
  }

  formatTimerDisplay(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    return `${this.pad(hours)}:${this.pad(minutes)}:${this.pad(secs)}`;
  }

  pad(num: number): string {
    return num.toString().padStart(2, '0');
  }

  getTotalTimeSpent(): string {
    // Calculate total seconds from completed logs only (matching backend calculation)
    const totalSeconds = this.timeLogs()
      .filter(log => !log.isRunning && log.durationSeconds !== null && log.durationSeconds !== undefined)
      .reduce((sum, log) => sum + (log.durationSeconds || 0), 0);
    
    const totalHours = totalSeconds / 3600;
    
    if (totalHours < 1) {
      const minutes = Math.floor(totalSeconds / 60);
      const seconds = totalSeconds % 60;
      if (seconds === 0) {
        return `${minutes} min`;
      }
      return `${minutes} min ${seconds} sec`;
    }
    return `${Math.round(totalHours * 10) / 10} hours`;
  }

  getHoursFromLog(log: TimeLog): number {
    // New timer-based system: calculate from durationSeconds or startTime/endTime
    if (log.durationSeconds !== undefined && log.durationSeconds !== null) {
      return log.durationSeconds / 3600; // Convert seconds to hours
    }
    if (log.startTime && log.endTime) {
      const start = new Date(log.startTime);
      const end = new Date(log.endTime);
      return (end.getTime() - start.getTime()) / (1000 * 3600); // Convert ms to hours
    }
    // Legacy system: use hoursSpent
    return log.hoursSpent || 0;
  }

  openLogTimeModal(): void {
    this.manualTimeLog = {
      hours: 0,
      minutes: 0,
      description: '',
      logDate: new Date().toISOString().split('T')[0]
    };
    this.showLogTimeModal.set(true);
  }

  closeLogTimeModal(): void {
    this.showLogTimeModal.set(false);
  }

  saveManualTimeLog(): void {
    const totalHours = this.manualTimeLog.hours + (this.manualTimeLog.minutes / 60);
    
    if (totalHours <= 0) {
      this.message.warning('Please enter a valid time amount');
      return;
    }
    
    const timeLog: CreateTimeLogDto = {
      taskId: this.taskId,
      hoursSpent: Math.round(totalHours * 100) / 100,
      logDate: this.manualTimeLog.logDate,
      description: this.manualTimeLog.description || 'Manual time entry'
    };
    
    this.taskService.createTimeLog(this.taskId, timeLog).subscribe({
      next: () => {
        this.loadTimeLogs();
        this.loadTask();
        this.closeLogTimeModal();
      },
      error: (err: any) => {
        console.error('Error saving time log:', err);
        this.message.error('Failed to save time log');
      }
    });
  }

  deleteTimeLog(logId: number): void {
    if (confirm('Are you sure you want to delete this time log?')) {
      // Implement delete if backend supports it
      console.log('Delete time log:', logId);
    }
  }

  formatTimeLogDate(date: Date | string): string {
    if (!date) return '';
    const d = new Date(date);
    return d.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  formatHoursDisplay(hours: number): string {
    if (hours < 1) {
      return `${Math.round(hours * 60)}m`;
    }
    return `${Math.round(hours * 10) / 10}h`;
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

  showTimerSwitchNotification(message: string, type: 'success' | 'error' | 'warning' | 'info'): void {
    // Use notification for timer switch - show warning notification
    // Action buttons will be handled through the existing UI if needed
    const notificationType = type === 'error' ? 'error' : type === 'warning' ? 'warning' : type === 'info' ? 'info' : 'warning';
    
    this.notification[notificationType](
      message, // title
      '', // content (empty, message is in title)
      {
        nzDuration: 10000, // 10 seconds
        nzPlacement: 'topRight'
      }
    );
    
    this.showTimerSwitchButton.set(true);
    
    // Auto-hide button after 10 seconds
    setTimeout(() => {
      this.showTimerSwitchButton.set(false);
    }, 10000);
  }

  hideToast(): void {
    // No-op: ng-zorro messages auto-dismiss
  }

  // Comments and History Methods
  loadComments(): void {
    const task = this.task();
    if (task?.comments) {
      this.comments.set(task.comments);
    }
  }

  loadHistory(): void {
    this.taskService.getTaskHistory(this.taskId).subscribe({
      next: (history) => {
        console.log('Task history loaded:', history);
        this.history.set(history || []);
      },
      error: (err) => {
        console.error('Error loading task history:', err);
        console.error('Error details:', err.error);
        this.history.set([]);
        // Don't show error toast - history is optional
      }
    });
  }

  sendComment(): void {
    const commentText = this.newCommentText().trim();
    if (!commentText) return;

    this.sendingComment.set(true);
    this.taskService.addComment(this.taskId, commentText).subscribe({
      next: () => {
        this.newCommentText.set('');
        this.sendingComment.set(false);
        // Reload task to get updated comments
        this.loadTask();
        this.showToastNotification('Comment added successfully', 'success');
      },
      error: (err) => {
        console.error('Error adding comment:', err);
        this.sendingComment.set(false);
        this.showToastNotification('Failed to add comment', 'error');
      }
    });
  }

  handleCommentKeyPress(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendComment();
    }
  }

  setActivityView(view: 'all' | 'comments' | 'history'): void {
    this.activityView.set(view);
  }

  getFilteredActivity(): any[] {
    const view = this.activityView();
    const commentsData = this.comments().map(c => ({ ...c, type: 'comment' }));
    const historyData = this.history().map(h => ({ ...h, type: 'history' }));
    
    if (view === 'comments') return commentsData;
    if (view === 'history') return historyData;
    
    // Combine and sort by date for 'all' view
    const combined = [...commentsData, ...historyData];
    return combined.sort((a, b) => {
      const dateA = new Date(a.createdDate || a.changedDate);
      const dateB = new Date(b.createdDate || b.changedDate);
      return dateB.getTime() - dateA.getTime();
    });
  }

  formatActivityText(item: any): string {
    if (item.type === 'comment') {
      return item.commentText;
    } else {
      // Format history item
      const user = item.user?.userName || 'Someone';
      const field = item.fieldChanged;
      const oldVal = item.oldValue || 'none';
      const newVal = item.newValue || 'none';
      return `${user} changed ${field} from "${oldVal}" to "${newVal}"`;
    }
  }

  formatFieldName(fieldChanged: string): string {
    const fieldNameMap: { [key: string]: string } = {
      'taskType': 'type',
      'dueDate': 'due date',
      'startDate': 'start date',
      'estimatedHours': 'estimated hours',
      'assignedTo': 'assignee',
      'status': 'status',
      'priority': 'priority'
    };
    
    return fieldNameMap[fieldChanged] || fieldChanged;
  }

  formatHistoryValue(value: string, fieldChanged: string): string {
    if (!value || value === 'none') return value;
    
    // Format date fields (dueDate, startDate)
    if (fieldChanged === 'dueDate' || fieldChanged === 'startDate') {
      try {
        const date = new Date(value);
        // Check if it's a valid date
        if (!isNaN(date.getTime())) {
          return date.toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric', 
            year: 'numeric' 
          });
        }
      } catch (e) {
        return value;
      }
    }
    
    // Format estimatedHours
    if (fieldChanged === 'estimatedHours') {
      return `${value}h`;
    }
    
    return value;
  }

  formatActivityDate(item: any): string {
    const date = new Date(item.createdDate || item.changedDate);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  ngOnDestroy(): void {
    // Don't stop the timer - let it persist
    // Just clean up the interval, but keep timer data in localStorage
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
    }
    
    // Clean up blob URLs
    this.imageUrls().forEach(url => URL.revokeObjectURL(url));
  }
}
