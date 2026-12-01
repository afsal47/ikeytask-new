import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextarea } from 'primeng/inputtextarea';
import { DropdownModule } from 'primeng/dropdown';
import { TagModule } from 'primeng/tag';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { MessageModule } from 'primeng/message';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToastModule } from 'primeng/toast';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmationService, MessageService } from 'primeng/api';
import { WorkspaceService, Workspace } from '../../../core/services/workspace.service';
import { AuthService } from '../../../core/services/auth.service';
import { WorkspaceStateService } from '../../../core/services/workspace-state.service';

@Component({
  selector: 'app-workspace-list',
  standalone: true,
  imports: [
    CommonModule, 
    FormsModule, 
    ButtonModule,
    DialogModule,
    InputTextModule,
    InputTextarea,
    DropdownModule,
    TagModule,
    ProgressSpinnerModule,
    MessageModule,
    ConfirmDialogModule,
    ToastModule,
    TooltipModule
  ],
  providers: [ConfirmationService, MessageService],
  templateUrl: './workspace-list.component.html',
  styleUrl: './workspace-list.component.scss'
})
export class WorkspaceListComponent implements OnInit {
  workspaces = signal<Workspace[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  showCreateModal = signal(false);
  showEditModal = signal(false);
  showDeleteModal = signal(false);
  showDetailsModal = signal(false);
  showInvitationsModal = signal(false);
  showInviteModal = signal(false);
  deletingWorkspaceId = signal<number | null>(null);
  saving = signal(false);
  selectedWorkspace = signal<Workspace | null>(null);
  workspaceDetails = signal<any>(null);
  invitations = signal<any[]>([]);
  inviteEmail = signal('');
  loadingInvitations = signal(false);
  
  newWorkspace: Partial<Workspace> = {
    workspaceName: '',
    description: '',
    status: 'Active'
  };
  
  editingWorkspace: Partial<Workspace> = {};
  
  statusOptions = [
    { label: 'Active', value: 'Active' },
    { label: 'Inactive', value: 'Inactive' },
    { label: 'Suspended', value: 'Suspended' }
  ];
  
  private authService = inject(AuthService);
  private workspaceService = inject(WorkspaceService);
  private workspaceStateService = inject(WorkspaceStateService);
  private confirmationService = inject(ConfirmationService);
  private messageService = inject(MessageService);

  ngOnInit(): void {
    this.loadWorkspaces();
  }

  loadWorkspaces(): void {
    const user = this.authService.getCurrentUser();
    if (!user?.tenantId) {
      this.error.set('User not authenticated');
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    this.workspaceService.getByTenant(user.tenantId).subscribe({
      next: (workspaces) => {
        this.workspaces.set(workspaces);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Failed to load workspaces');
        this.loading.set(false);
        console.error('Error loading workspaces:', err);
      }
    });
  }

  onWorkspaceClick(workspaceId: number): void {
    // Set active workspace
    this.workspaceStateService.setActiveWorkspace(workspaceId);
  }

  onViewProjectsClick(workspaceId: number, event: Event): void {
    // Stop event propagation to prevent card click
    event.stopPropagation();
    // Set active workspace before navigating
    this.workspaceStateService.setActiveWorkspace(workspaceId);
  }

  isActiveWorkspace(workspaceId: number): boolean {
    return this.workspaceStateService.activeWorkspaceId() === workspaceId;
  }

  getStatusSeverity(status: string): string {
    const statusMap: { [key: string]: string } = {
      'Active': 'success',
      'Inactive': 'secondary',
      'Suspended': 'warning'
    };
    return statusMap[status] || 'secondary';
  }

  formatDate(dateString: string): string {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  }

  // Create Workspace
  openCreateModal(): void {
    this.newWorkspace = {
      workspaceName: '',
      description: '',
      status: 'Active'
    };
    this.showCreateModal.set(true);
  }

  closeCreateModal(): void {
    this.showCreateModal.set(false);
    this.newWorkspace = {
      workspaceName: '',
      description: '',
      status: 'Active'
    };
  }

  createWorkspace(): void {
    if (!this.newWorkspace.workspaceName) {
      this.error.set('Workspace name is required');
      return;
    }

    this.saving.set(true);
    this.error.set(null);

    const workspaceData = {
      workspaceName: this.newWorkspace.workspaceName,
      description: this.newWorkspace.description || '',
      settings: this.newWorkspace.settings
    };

    this.workspaceService.create(workspaceData).subscribe({
      next: () => {
        this.saving.set(false);
        this.messageService.add({ severity: 'success', summary: 'Success', detail: 'Workspace created successfully' });
        this.closeCreateModal();
        this.loadWorkspaces();
      },
      error: (err) => {
        this.saving.set(false);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: err.error?.message || 'Failed to create workspace' });
        console.error('Error creating workspace:', err);
      }
    });
  }

  // Edit Workspace
  openEditModal(workspace: Workspace): void {
    this.editingWorkspace = {
      id: workspace.id,
      workspaceName: workspace.workspaceName,
      description: workspace.description || '',
      status: workspace.status
    };
    this.showEditModal.set(true);
  }

  closeEditModal(): void {
    this.showEditModal.set(false);
    this.editingWorkspace = {};
  }

  updateWorkspace(): void {
    if (!this.editingWorkspace.id || !this.editingWorkspace.workspaceName) {
      this.error.set('Workspace name is required');
      return;
    }

    this.saving.set(true);
    this.error.set(null);

    const updateData = {
      workspaceName: this.editingWorkspace.workspaceName,
      description: this.editingWorkspace.description,
      status: this.editingWorkspace.status
    };

    this.workspaceService.update(this.editingWorkspace.id, updateData).subscribe({
      next: () => {
        this.saving.set(false);
        this.messageService.add({ severity: 'success', summary: 'Success', detail: 'Workspace updated successfully' });
        this.closeEditModal();
        this.loadWorkspaces();
        // If this was the active workspace, update it
        if (this.workspaceStateService.activeWorkspaceId() === this.editingWorkspace.id) {
          // Workspace name might have changed, but ID stays same
        }
      },
      error: (err) => {
        this.saving.set(false);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: err.error?.message || 'Failed to update workspace' });
        console.error('Error updating workspace:', err);
      }
    });
  }

  // Delete Workspace
  openDeleteModal(workspaceId: number): void {
    const workspace = this.workspaces().find(w => w.id === workspaceId);
    if (!workspace) return;

    this.confirmationService.confirm({
      message: `Are you sure you want to delete workspace "${workspace.workspaceName}"? This action cannot be undone.`,
      header: 'Confirm Delete',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.deleteWorkspace(workspaceId);
      }
    });
  }

  deleteWorkspace(workspaceId: number): void {
    this.saving.set(true);
    this.error.set(null);

    this.workspaceService.delete(workspaceId).subscribe({
      next: () => {
        this.saving.set(false);
        this.messageService.add({ severity: 'success', summary: 'Success', detail: 'Workspace deleted successfully' });
        // If deleted workspace was active, clear it
        if (this.workspaceStateService.activeWorkspaceId() === workspaceId) {
          this.workspaceStateService.clearActiveWorkspace();
        }
        this.loadWorkspaces();
      },
      error: (err) => {
        this.saving.set(false);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: err.error?.message || 'Failed to delete workspace' });
        console.error('Error deleting workspace:', err);
      }
    });
  }

  // View workspace details
  openDetailsModal(workspace: Workspace): void {
    this.selectedWorkspace.set(workspace);
    this.loading.set(true);
    this.workspaceService.getDetails(workspace.id).subscribe({
      next: (details) => {
        this.workspaceDetails.set(details);
        this.loading.set(false);
        this.showDetailsModal.set(true);
      },
      error: (err) => {
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to load workspace details' });
        this.loading.set(false);
        console.error('Error loading workspace details:', err);
      }
    });
  }

  closeDetailsModal(): void {
    this.showDetailsModal.set(false);
    this.selectedWorkspace.set(null);
    this.workspaceDetails.set(null);
  }

  refreshWorkspaceDetails(): void {
    const workspace = this.selectedWorkspace();
    if (!workspace) return;
    
    this.loading.set(true);
    this.workspaceService.getDetails(workspace.id).subscribe({
      next: (details) => {
        this.workspaceDetails.set(details);
        this.loading.set(false);
        this.messageService.add({ severity: 'success', summary: 'Refreshed', detail: 'Workspace details updated' });
      },
      error: (err) => {
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to refresh workspace details' });
        this.loading.set(false);
        console.error('Error refreshing workspace details:', err);
      }
    });
  }

  // Leave workspace
  leaveWorkspace(workspaceId: number): void {
    this.confirmationService.confirm({
      message: 'Are you sure you want to leave this workspace? You will lose access to all projects and tasks in this workspace.',
      header: 'Confirm Leave',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.saving.set(true);
        this.workspaceService.leaveWorkspace(workspaceId).subscribe({
          next: () => {
            this.saving.set(false);
            this.messageService.add({ severity: 'success', summary: 'Success', detail: 'Left workspace successfully' });
            if (this.workspaceStateService.activeWorkspaceId() === workspaceId) {
              this.workspaceStateService.clearActiveWorkspace();
            }
            this.loadWorkspaces();
          },
          error: (err) => {
            this.saving.set(false);
            this.messageService.add({ severity: 'error', summary: 'Error', detail: err.error?.message || 'Failed to leave workspace' });
          }
        });
      }
    });
  }

  // Dismiss workspace (owner only)
  dismissWorkspace(workspaceId: number): void {
    this.confirmationService.confirm({
      message: 'Are you sure you want to dismiss this workspace? This will remove all members and cannot be undone.',
      header: 'Confirm Dismiss',
      icon: 'pi pi-exclamation-triangle',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.saving.set(true);
        this.workspaceService.dismissWorkspace(workspaceId).subscribe({
          next: () => {
            this.saving.set(false);
            this.messageService.add({ severity: 'success', summary: 'Success', detail: 'Workspace dismissed successfully' });
            if (this.workspaceStateService.activeWorkspaceId() === workspaceId) {
              this.workspaceStateService.clearActiveWorkspace();
            }
            this.loadWorkspaces();
          },
          error: (err) => {
            this.saving.set(false);
            this.messageService.add({ severity: 'error', summary: 'Error', detail: err.error?.message || 'Failed to dismiss workspace' });
          }
        });
      }
    });
  }

  // Invitation management
  openInvitationsModal(workspace: Workspace): void {
    this.selectedWorkspace.set(workspace);
    this.loadInvitations(workspace.id);
    this.showInvitationsModal.set(true);
  }

  closeInvitationsModal(): void {
    this.showInvitationsModal.set(false);
    this.selectedWorkspace.set(null);
    this.invitations.set([]);
  }

  loadInvitations(workspaceId: number): void {
    this.loadingInvitations.set(true);
    this.workspaceService.getInvitations(workspaceId).subscribe({
      next: (invitations) => {
        this.invitations.set(invitations);
        this.loadingInvitations.set(false);
      },
      error: (err) => {
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to load invitations' });
        this.loadingInvitations.set(false);
      }
    });
  }

  openInviteModal(workspace: Workspace): void {
    this.selectedWorkspace.set(workspace);
    this.inviteEmail.set('');
    this.showInviteModal.set(true);
  }

  closeInviteModal(): void {
    this.showInviteModal.set(false);
    this.inviteEmail.set('');
  }

  sendInvitation(): void {
    const workspace = this.selectedWorkspace();
    if (!workspace || !this.inviteEmail().trim()) {
      this.messageService.add({ severity: 'warn', summary: 'Warning', detail: 'Please enter an email address' });
      return;
    }

    this.saving.set(true);
    this.workspaceService.createInvitation(workspace.id, this.inviteEmail().trim()).subscribe({
      next: () => {
        this.saving.set(false);
        this.messageService.add({ severity: 'success', summary: 'Success', detail: 'Invitation sent successfully' });
        this.closeInviteModal();
        if (this.showInvitationsModal()) {
          this.loadInvitations(workspace.id);
        }
      },
      error: (err) => {
        this.saving.set(false);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: err.error?.message || 'Failed to send invitation' });
      }
    });
  }

  cancelInvitation(invitationId: number): void {
    this.saving.set(true);
    this.workspaceService.cancelInvitation(invitationId).subscribe({
      next: () => {
        this.saving.set(false);
        this.messageService.add({ severity: 'success', summary: 'Success', detail: 'Invitation cancelled' });
        const workspace = this.selectedWorkspace();
        if (workspace) {
          this.loadInvitations(workspace.id);
        }
      },
      error: (err) => {
        this.saving.set(false);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: err.error?.message || 'Failed to cancel invitation' });
      }
    });
  }

  isWorkspaceOwner(workspace: Workspace): boolean {
    const user = this.authService.getCurrentUser();
    return workspace.ownerId === user?.id;
  }

}
