import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { WorkspaceService } from '../../../core/services/workspace.service';
import { AuthService } from '../../../core/services/auth.service';
import { WorkspaceStateService } from '../../../core/services/workspace-state.service';
import { Store } from '@ngrx/store';
import { AppState } from '../../../core/state';
import { selectCurrentUser } from '../../../core/state/auth';

@Component({
  selector: 'app-accept-invitation',
  standalone: true,
  imports: [
    CommonModule,
    ButtonModule,
    MessageModule,
    ProgressSpinnerModule
  ],
  templateUrl: './accept-invitation.component.html',
  styleUrl: './accept-invitation.component.scss'
})
export class AcceptInvitationComponent implements OnInit {
  token = signal<string | null>(null);
  loading = signal(false);
  error = signal('');
  success = signal('');
  workspaceName = signal('');
  inviterName = signal('');
  accepted = signal(false);
  currentUserEmail = signal('');

  constructor(
    private workspaceService: WorkspaceService,
    private authService: AuthService,
    private workspaceStateService: WorkspaceStateService,
    private store: Store<AppState>,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    // Get token from query params
    this.route.queryParams.subscribe(params => {
      const token = params['token'];
      
      if (!token) {
        this.error.set('Invalid invitation link. Token is missing.');
        return;
      }

      this.token.set(token);

      // Check if user is logged in
      this.checkAuthAndAccept();
    });
  }

  checkAuthAndAccept(): void {
    const currentUser = this.authService.getCurrentUser();
    
    if (!currentUser) {
      // User not logged in - redirect to login with return URL
      const returnUrl = `/auth/accept-invitation?token=${this.token()}`;
      this.router.navigate(['/auth/login'], { queryParams: { returnUrl } });
      return;
    }

    // Store current user email for display
    this.currentUserEmail.set(currentUser.email || '');

    // User is logged in, proceed with acceptance
    this.handleAccept();
  }

  handleAccept(): void {
    const token = this.token();
    if (!token) {
      this.error.set('Invalid invitation token');
      return;
    }

    this.loading.set(true);
    this.error.set('');
    this.success.set('');

    this.workspaceService.acceptInvitation(token).subscribe({
      next: (response) => {
        this.accepted.set(true);
        this.success.set('Workspace invitation accepted successfully!');
        this.workspaceName.set(response.workspace?.workspaceName || 'the workspace');
        
        // Set the accepted workspace as active
        if (response.workspace?.id) {
          this.workspaceStateService.setActiveWorkspace(response.workspace.id);
        }
        
        // Reload workspaces from API to get the updated list
        const currentUser = this.authService.getCurrentUser();
        if (currentUser?.tenantId) {
          this.workspaceService.getByTenant(currentUser.tenantId).subscribe({
            next: (workspaces) => {
              // Store updated workspaces in sessionStorage to signal layout to use API data
              sessionStorage.setItem('workspaces_refresh', 'true');
              sessionStorage.setItem('workspaces_data', JSON.stringify(workspaces));
              
              // Navigate to dashboard - layout will detect refresh flag
              setTimeout(() => {
                this.router.navigate(['/dashboard']);
              }, 1500);
            },
            error: () => {
              // Even if workspace reload fails, navigate to dashboard
              setTimeout(() => {
                this.router.navigate(['/dashboard']);
              }, 1500);
            }
          });
        } else {
          // Fallback: navigate to dashboard
          setTimeout(() => {
            this.router.navigate(['/dashboard']);
          }, 2000);
        }
      },
      error: (err) => {
        const currentUser = this.authService.getCurrentUser();
        const userEmail = currentUser?.email || 'unknown';
        let errorMessage = err.error?.message || err.error?.error || 'Failed to accept invitation. Please try again.';
        
        // If it's an email mismatch error, add more context
        if (errorMessage.includes('different email address')) {
          errorMessage = `${errorMessage}\n\nYou are currently logged in as: ${userEmail}\n\nPlease make sure you're logged in with the email address the invitation was sent to, or contact the workspace owner to resend the invitation to ${userEmail}.`;
        }
        
        this.error.set(errorMessage);
        this.loading.set(false);
      }
    });
  }

  openApp(): void {
    // Navigate to dashboard
    this.router.navigate(['/dashboard']);
  }
}

