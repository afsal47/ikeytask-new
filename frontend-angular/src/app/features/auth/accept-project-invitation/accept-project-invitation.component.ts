import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { ProjectService } from '../../../core/services/project.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-accept-project-invitation',
  standalone: true,
  imports: [
    CommonModule,
    ButtonModule,
    MessageModule,
    ProgressSpinnerModule
  ],
  templateUrl: './accept-project-invitation.component.html',
  styleUrl: './accept-project-invitation.component.scss'
})
export class AcceptProjectInvitationComponent implements OnInit {
  token = signal<string | null>(null);
  action = signal<string>(''); // 'accept' or 'decline'
  loading = signal(false);
  error = signal('');
  success = signal('');
  projectName = signal('');
  inviterName = signal('');
  accepted = signal(false);
  declined = signal(false);

  constructor(
    private projectService: ProjectService,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    // Get token and action from query params
    this.route.queryParams.subscribe(params => {
      const token = params['token'];
      const action = params['action'] || 'accept';
      
      if (!token) {
        this.error.set('Invalid invitation link. Token is missing.');
        return;
      }

      this.token.set(token);
      this.action.set(action.toLowerCase());

      // If action is decline, handle it immediately
      if (this.action() === 'decline') {
        this.handleDecline();
      } else {
        // For accept, check if user is logged in
        this.checkAuthAndAccept();
      }
    });
  }

  checkAuthAndAccept(): void {
    const currentUser = this.authService.getCurrentUser();
    
    if (!currentUser) {
      // User not logged in - redirect to login with return URL
      const returnUrl = `/auth/accept-project-invitation?token=${this.token()}&action=accept`;
      this.router.navigate(['/auth/login'], { queryParams: { returnUrl } });
      return;
    }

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

    this.projectService.acceptInvitation(token).subscribe({
      next: (response) => {
        this.accepted.set(true);
        this.success.set('Project invitation accepted successfully!');
        this.projectName.set(response.project?.projectName || 'the project');
        
        // Redirect to project after 2 seconds
        setTimeout(() => {
          if (response.project?.id) {
            this.router.navigate(['/projects', response.project.id]);
          } else {
            this.router.navigate(['/projects']);
          }
        }, 2000);
      },
      error: (err) => {
        this.error.set(err.error?.message || err.error?.error || 'Failed to accept invitation. Please try again.');
        this.loading.set(false);
      }
    });
  }

  handleDecline(): void {
    // For now, just show a message
    // In the future, we could add a decline endpoint
    this.declined.set(true);
    this.error.set('Invitation declined. You can close this page.');
  }

  openApp(): void {
    // Navigate to projects page
    this.router.navigate(['/projects']);
  }
}

