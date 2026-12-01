import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { toSignal } from '@angular/core/rxjs-interop';
import { forkJoin, of } from 'rxjs';
import { catchError, timeout } from 'rxjs/operators';
import { ProjectService } from '../../../core/services/project.service';
import { TaskService } from '../../../core/services/task.service';
import { AuthService } from '../../../core/services/auth.service';
import { AppState } from '../../../core/state';
import { selectCurrentUser } from '../../../core/state/auth';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
  private store = inject(Store<AppState>);
  currentUser = toSignal(this.store.select(selectCurrentUser), { initialValue: null });
  stats = signal({
    totalProjects: 0,
    activeProjects: 0,
    totalTasks: 0,
    completedTasks: 0,
    myTasks: 0
  });
  recentTasks = signal<any[]>([]);
  loading = signal(true);

  constructor(
    private projectService: ProjectService,
    private taskService: TaskService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    this.loading.set(true);

    // As in the production bundle (chunk-6ZDBRQMF.js): each source times out after 15 s and falls back to [],
    // so one failing call no longer zeroes the other's stats.
    const timeoutMs = 15000;
    forkJoin([
      this.projectService.getAll().pipe(timeout(timeoutMs), catchError(() => of([]))),
      this.taskService.getAll().pipe(timeout(timeoutMs), catchError(() => of([])))
    ]).subscribe({
      next: ([projectsResult, tasksResult]) => {
        const projects: any[] = Array.isArray(projectsResult) ? projectsResult : [];
        const tasks: any[] = Array.isArray(tasksResult) ? tasksResult : [];
        const activeProjects = projects.filter(p => p.status === 'Active');
        const completedTasks = tasks.filter(t => t.status === 'Done');
        const myTasks = tasks.filter(t => t.assignedTo === this.currentUser()?.id);
        const recentTasks = tasks.slice(0, 5);

        this.stats.set({
          totalProjects: projects.length,
          activeProjects: activeProjects.length,
          totalTasks: tasks.length,
          completedTasks: completedTasks.length,
          myTasks: myTasks.length
        });

        this.recentTasks.set(recentTasks);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  getStatusBadgeClass(status: string): string {
    const statusMap: { [key: string]: string } = {
      'Backlog': 'badge-secondary',
      'In Progress': 'badge-warning',
      'Done': 'badge-success'
    };
    return statusMap[status] || 'badge-secondary';
  }

  getPriorityBadgeClass(priority: string): string {
    const priorityMap: { [key: string]: string } = {
      'High': 'badge-danger',
      'Medium': 'badge-warning',
      'Low': 'badge-secondary'
    };
    return priorityMap[priority] || 'badge-secondary';
  }
}
