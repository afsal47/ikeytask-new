import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Store } from '@ngrx/store';
import { toSignal } from '@angular/core/rxjs-interop';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { DropdownModule } from 'primeng/dropdown';
import { TagModule } from 'primeng/tag';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { MessageModule } from 'primeng/message';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToastModule } from 'primeng/toast';
import { ConfirmationService, MessageService } from 'primeng/api';
import { UserService, User, CreateUserDto, Role } from '../../../core/services/user.service';
import { AuthService } from '../../../core/services/auth.service';
import { WorkspaceService } from '../../../core/services/workspace.service';
import { WorkspaceStateService } from '../../../core/services/workspace-state.service';
import { AppState } from '../../../core/state';
import { selectCurrentUser } from '../../../core/state/auth';
import { HasPermissionDirective } from '../../../core/directives/has-permission.directive';

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [
    CommonModule, 
    FormsModule, 
    HasPermissionDirective,
    ButtonModule,
    TableModule,
    DialogModule,
    InputTextModule,
    PasswordModule,
    DropdownModule,
    TagModule,
    ProgressSpinnerModule,
    MessageModule,
    ConfirmDialogModule,
    ToastModule
  ],
  providers: [ConfirmationService, MessageService],
  templateUrl: './user-list.component.html',
  styleUrl: './user-list.component.scss'
})
export class UserListComponent implements OnInit {
  users = signal<User[]>([]);
  roles = signal<Role[]>([]);
  loading = signal(false);
  error = signal('');
  success = signal('');
  
  // Modal state
  showModal = signal(false);
  showInvitationModal = signal(false);
  showInvitationList = signal(false);
  showRoleEditModal = signal(false);
  isEditing = signal(false);
  currentUserId = signal<number | null>(null);
  currentUserForRoleEdit = signal<User | null>(null);
  invitations = signal<any[]>([]);
  
  // Form fields
  userName = '';
  email = '';
  password = '';
  confirmPassword = '';
  roleId: number | null = null;
  status = 'Active';
  
  // Role edit form fields
  selectedWorkspaceRoleId: number | null = null;
  
  // Invitation form fields
  invitationEmail = '';

  private store = inject(Store<AppState>);
  currentUser = toSignal(this.store.select(selectCurrentUser), { initialValue: null });
  private confirmationService = inject(ConfirmationService);
  private messageService = inject(MessageService);

  roleOptions: any[] = [];
  statusOptions = [
    { label: 'Active', value: 'Active' },
    { label: 'Inactive', value: 'Inactive' }
  ];

  constructor(
    private userService: UserService,
    private authService: AuthService,
    private workspaceService: WorkspaceService,
    private workspaceStateService: WorkspaceStateService
  ) {}

  ngOnInit(): void {
    this.loadUsers();
    this.loadRoles();
    
    // Load invitations if there's an active workspace
    const workspaceId = this.workspaceStateService.activeWorkspaceId();
    if (workspaceId) {
      this.loadInvitations();
    }

    // Auto-refresh invitations every 30 seconds if list is visible
    setInterval(() => {
      if (this.showInvitationList() && workspaceId) {
        this.loadInvitations();
      }
    }, 30000);
  }

  loadRoles(): void {
    this.userService.getAvailableRoles().subscribe({
      next: (roles) => {
        this.roles.set(roles);
        this.roleOptions = roles.map(r => ({ label: r.name, value: r.id }));
        // Set default role if available
        if (roles.length > 0 && !this.roleId) {
          this.roleId = roles[0].id;
        }
      },
      error: (err) => {
        console.error('Error loading roles:', err);
      }
    });
  }

  loadUsers(): void {
    // Check if user is authenticated
    if (!this.authService.isAuthenticated()) {
      this.error.set('You must be logged in to view users.');
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.error.set('');
    
    this.userService.getAllUsers().subscribe({
      next: (users) => {
        this.users.set(users);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error loading users:', err);
        if (err.status === 401) {
          this.error.set('Authentication failed. Please log in again.');
        } else {
          this.error.set(err.error?.message || 'Failed to load users. Please try again.');
        }
        this.loading.set(false);
      }
    });
  }

  openAddModal(): void {
    this.resetForm();
    this.isEditing.set(false);
    this.showModal.set(true);
  }

  openEditModal(user: User): void {
    this.userName = user.userName;
    this.email = user.email;
    this.roleId = user.roleId || null;
    this.status = user.status;
    this.password = '';
    this.confirmPassword = '';
    this.currentUserId.set(user.id);
    this.isEditing.set(true);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.resetForm();
  }

  resetForm(): void {
    this.userName = '';
    this.email = '';
    this.password = '';
    this.confirmPassword = '';
    this.roleId = this.roles().length > 0 ? this.roles()[0].id : null;
    this.status = 'Active';
    this.currentUserId.set(null);
    this.error.set('');
  }

  onSubmit(): void {
    // Validation
    if (!this.userName || !this.email || (!this.isEditing() && !this.password)) {
      this.error.set('Please fill in all required fields');
      return;
    }

    if (!this.roleId) {
      this.error.set('Please select a role');
      return;
    }

    if (!this.isEditing() && this.password !== this.confirmPassword) {
      this.error.set('Passwords do not match');
      return;
    }

    if (!this.isEditing() && this.password.length < 6) {
      this.error.set('Password must be at least 6 characters');
      return;
    }

    this.loading.set(true);
    this.error.set('');

    if (this.isEditing()) {
      this.updateUser();
    } else {
      this.createUser();
    }
  }

  createUser(): void {
    if (!this.roleId) {
      this.error.set('Please select a role');
      this.loading.set(false);
      return;
    }

    const userData: CreateUserDto = {
      userName: this.userName,
      email: this.email,
      password: this.password,
      roleId: this.roleId
    };

    this.userService.createUser(userData).subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: 'Success', detail: 'User created successfully' });
        this.closeModal();
        this.loadUsers();
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to create user');
        this.loading.set(false);
      }
    });
  }

  updateUser(): void {
    const userId = this.currentUserId();
    if (!userId) return;

    const userData: any = {
      userName: this.userName,
      email: this.email,
      status: this.status
    };

    if (this.roleId) {
      userData.roleId = this.roleId;
    }

    if (this.password) {
      if (this.password !== this.confirmPassword) {
        this.error.set('Passwords do not match');
        this.loading.set(false);
        return;
      }
      userData.password = this.password;
    }

    this.userService.updateUser(userId, userData).subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: 'Success', detail: 'User updated successfully' });
        this.closeModal();
        this.loadUsers();
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to update user');
        this.loading.set(false);
      }
    });
  }

  deleteUser(user: User): void {
    if (user.id === this.currentUser()?.id) {
      this.messageService.add({ severity: 'error', summary: 'Error', detail: 'You cannot delete your own account' });
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${user.userName}?`,
      header: 'Confirm Delete',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.userService.deleteUser(user.id).subscribe({
          next: () => {
            this.messageService.add({ severity: 'success', summary: 'Success', detail: 'User deleted successfully' });
            this.loadUsers();
          },
          error: (err) => {
            this.messageService.add({ severity: 'error', summary: 'Error', detail: err.error?.message || 'Failed to delete user' });
          }
        });
      }
    });
  }

  getRoleSeverity(role: Role | undefined): string {
    if (!role) return 'secondary';
    const roleMap: { [key: string]: string } = {
      'Admin': 'danger',
      'Manager': 'warning',
      'Team Lead': 'info',
      'Developer': 'secondary'
    };
    return roleMap[role.name] || 'secondary';
  }

  getRoleName(user: User): string {
    return user.role?.name || 'No Role';
  }

  getStatusSeverity(status: string): string {
    return status === 'Active' ? 'success' : 'secondary';
  }

  // Workspace invitation methods
  openInvitationModal(): void {
    this.invitationEmail = '';
    this.showInvitationModal.set(true);
    this.error.set('');
  }

  closeInvitationModal(): void {
    this.showInvitationModal.set(false);
    this.invitationEmail = '';
    this.error.set('');
  }

  sendWorkspaceInvitation(): void {
    const workspaceId = this.workspaceStateService.activeWorkspaceId();
    if (!workspaceId) {
      this.error.set('No active workspace selected');
      return;
    }

    if (!this.invitationEmail) {
      this.error.set('Please enter an email address');
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(this.invitationEmail)) {
      this.error.set('Please enter a valid email address');
      return;
    }

    this.loading.set(true);
    this.error.set('');

    // Send invitation without role - role will be assigned when adding to projects
    this.workspaceService.createInvitation(workspaceId, this.invitationEmail).subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: 'Success', detail: 'Workspace invitation sent successfully' });
        this.closeInvitationModal();
        this.loadInvitations();
      },
      error: (err) => {
        this.error.set(err.error?.message || err.error?.error || 'Failed to send invitation. Please try again.');
        this.loading.set(false);
      }
    });
  }

  loadInvitations(): void {
    const workspaceId = this.workspaceStateService.activeWorkspaceId();
    if (!workspaceId) return;

    this.workspaceService.getInvitations(workspaceId).subscribe({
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
    this.confirmationService.confirm({
      message: 'Are you sure you want to cancel this invitation?',
      header: 'Confirm Cancel',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.workspaceService.cancelInvitation(invitationId).subscribe({
          next: () => {
            this.messageService.add({ severity: 'success', summary: 'Success', detail: 'Invitation cancelled successfully' });
            this.loadInvitations();
          },
          error: (err) => {
            this.messageService.add({ severity: 'error', summary: 'Error', detail: err.error?.message || 'Failed to cancel invitation' });
          }
        });
      }
    });
  }

  toggleInvitationList(): void {
    this.showInvitationList.set(!this.showInvitationList());
    if (this.showInvitationList()) {
      this.loadInvitations();
    }
  }

  getInvitationStatusSeverity(status: string): string {
    const statusMap: { [key: string]: string } = {
      'Pending': 'warning',
      'Accepted': 'success',
      'Expired': 'danger',
      'Cancelled': 'secondary'
    };
    return statusMap[status] || 'secondary';
  }

  getUserInitials(userName: string): string {
    if (!userName) return '';
    const parts = userName.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
    }
    return userName.charAt(0).toUpperCase();
  }

  getWorkspaceRoleName(user: User): string {
    if (user.isOwner) {
      return 'Workspace owner';
    }
    if (user.workspaceRole) {
      return user.workspaceRole.name;
    }
    return 'Member';
  }

  // Workspace role editing methods
  openRoleEditModal(user: User): void {
    // Don't allow editing workspace owner's role
    if (user.isOwner) {
      this.messageService.add({ severity: 'warn', summary: 'Warning', detail: 'Cannot change workspace owner role' });
      return;
    }
    
    this.currentUserForRoleEdit.set(user);
    this.selectedWorkspaceRoleId = user.workspaceRole?.id || null;
    this.error.set('');
    this.showRoleEditModal.set(true);
  }

  closeRoleEditModal(): void {
    this.showRoleEditModal.set(false);
    this.currentUserForRoleEdit.set(null);
    this.selectedWorkspaceRoleId = null;
    this.error.set('');
  }

  updateWorkspaceRole(): void {
    const user = this.currentUserForRoleEdit();
    if (!user) return;

    const workspaceId = this.workspaceStateService.activeWorkspaceId();
    if (!workspaceId) {
      this.error.set('No active workspace selected');
      return;
    }

    this.loading.set(true);
    this.error.set('');

    this.userService.updateUserWorkspaceRole(user.id, workspaceId, this.selectedWorkspaceRoleId).subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: 'Success', detail: 'Workspace role updated successfully' });
        this.closeRoleEditModal();
        this.loadUsers();
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to update workspace role');
        this.loading.set(false);
      }
    });
  }
}
