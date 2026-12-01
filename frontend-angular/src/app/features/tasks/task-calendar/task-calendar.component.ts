import { Component, OnInit, OnChanges, SimpleChanges, signal, computed, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { CalendarModule } from 'primeng/calendar';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { TagModule } from 'primeng/tag';
import { TaskService, Task } from '../../../core/services/task.service';
import { ProjectService, Project } from '../../../core/services/project.service';
import { UserService, User } from '../../../core/services/user.service';

interface CalendarDay {
  date: Date;
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  tasks: Task[];
}

interface CalendarWeek {
  days: CalendarDay[];
}

@Component({
  selector: 'app-task-calendar',
  standalone: true,
  imports: [
    CommonModule, 
    FormsModule,
    ButtonModule,
    DropdownModule,
    CalendarModule,
    ProgressSpinnerModule,
    TagModule
  ],
  templateUrl: './task-calendar.component.html',
  styleUrl: './task-calendar.component.scss'
})
export class TaskCalendarComponent implements OnInit, OnChanges {
  @Input() projectId?: number;
  @Output() createTaskRequested = new EventEmitter<Date>();
  @Output() createEventRequested = new EventEmitter<Date>();
  @Output() taskClicked = new EventEmitter<number>();
  
  tasks = signal<Task[]>([]);
  projects = signal<Project[]>([]);
  users = signal<User[]>([]);
  loading = signal(true);
  
  currentDate = signal(new Date());
  selectedDate = signal<Date | null>(null);
  filterProjectId = signal<number | undefined>(undefined);
  
  projectOptions: any[] = [];
  
  private dataLoaded = false;
  private lastProjectId?: number;
  
  // Computed calendar data - 5 days with current date in middle
  calendarDays = computed(() => this.generateCalendarDays());
  currentMonthYear = computed(() => {
    const date = this.currentDate();
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  });

  constructor(
    private taskService: TaskService,
    private projectService: ProjectService,
    private userService: UserService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // If projectId is provided as input, use it for filtering
    if (this.projectId) {
      this.filterProjectId.set(this.projectId);
      this.lastProjectId = this.projectId;
    }
    // Only load data if not already loaded
    if (!this.dataLoaded) {
      this.loadData();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    // Only reload if projectId actually changed
    if (changes['projectId'] && !changes['projectId'].firstChange) {
      const newProjectId = changes['projectId'].currentValue;
      if (newProjectId !== this.lastProjectId) {
        this.filterProjectId.set(newProjectId);
        this.lastProjectId = newProjectId;
        // Reload tasks when projectId changes, but keep projects and users cached
        this.loadTasksOnly();
      }
    }
  }

  loadData(): void {
    this.loading.set(true);
    const projectFilter = this.filterProjectId();
    Promise.all([
      this.taskService.getAll(projectFilter).toPromise(),
      this.projectService.getAll().toPromise(),
      this.userService.getAllUsers().toPromise()
    ]).then(([tasks, projects, users]) => {
      this.tasks.set(tasks || []);
      this.projects.set(projects || []);
      this.users.set(users || []);
      this.projectOptions = [
        { label: 'All Projects', value: undefined },
        ...(projects || []).map(p => ({ label: p.projectName, value: p.id }))
      ];
      this.loading.set(false);
      this.dataLoaded = true;
    });
  }

  loadTasksOnly(): void {
    // Only reload tasks when projectId changes, not projects/users
    this.loading.set(true);
    const projectFilter = this.filterProjectId();
    this.taskService.getAll(projectFilter).subscribe({
      next: (tasks) => {
        this.tasks.set(tasks || []);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  refreshCalendar(): void {
    this.loadData();
  }

  generateCalendarDays(): CalendarDay[] {
    // Generate 5 days: 2 before current, current (middle), 2 after current
    const days: CalendarDay[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const currentViewDate = this.currentDate();
    
    for (let i = -2; i <= 2; i++) {
      const dayDate = new Date(currentViewDate);
      dayDate.setDate(currentViewDate.getDate() + i);
      days.push(this.createCalendarDay(dayDate, true, today));
    }
    
    return days;
  }

  createCalendarDay(date: Date, isCurrentMonth: boolean, today: Date): CalendarDay {
    const dayDate = new Date(date);
    dayDate.setHours(0, 0, 0, 0);
    
    const isToday = dayDate.getTime() === today.getTime();
    const tasks = this.getTasksForDate(date);
    
    return {
      date: dayDate,
      dayNumber: date.getDate(),
      isCurrentMonth,
      isToday,
      tasks
    };
  }

  getTasksForDate(date: Date): Task[] {
    const tasks = this.tasks();
    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);
    
    return tasks.filter(task => {
      if (!task.dueDate) return false;
      
      const taskDate = new Date(task.dueDate);
      taskDate.setHours(0, 0, 0, 0);
      
      return taskDate.getTime() === targetDate.getTime();
    });
  }

  getUnscheduledTasks(): Task[] {
    const tasks = this.tasks();
    // As in the production bundle (chunk-K7MWICAL.js): no due date, or status 'Scheduled' (which took the place of
    // Old's 'Backlog' here), regardless of due date. A Scheduled task with a due date therefore also shows in the
    // waiting list, as Backlog tasks did in Old.
    return tasks.filter(task => !task.dueDate || task.status === 'Scheduled');
  }

  previousDay(): void {
    const current = this.currentDate();
    const newDate = new Date(current);
    newDate.setDate(current.getDate() - 1);
    this.currentDate.set(newDate);
  }

  nextDay(): void {
    const current = this.currentDate();
    const newDate = new Date(current);
    newDate.setDate(current.getDate() + 1);
    this.currentDate.set(newDate);
  }

  goToToday(): void {
    this.currentDate.set(new Date());
  }

  onDateClick(day: CalendarDay): void {
    if (!day.isCurrentMonth) return;
    this.selectedDate.set(day.date);
  }

  viewTaskDetail(taskId: number, event: Event): void {
    event.stopPropagation();
    // Emit event to parent component to open task detail panel
    this.taskClicked.emit(taskId);
  }

  getUserName(userId: number): string {
    const user = this.users().find(u => u.id === userId);
    return user?.userName || 'Unknown';
  }

  getUserInitials(userName: string): string {
    if (!userName) return 'U';
    
    const names = userName.split(' ');
    if (names.length >= 2) {
      return (names[0][0] + names[names.length - 1][0]).toUpperCase();
    }
    return userName.substring(0, 2).toUpperCase();
  }

  getStatusColor(status: string): string {
    return this.taskService.getStatusColor(status);
  }

  getPriorityClass(priority: string): string {
    const priorityMap: { [key: string]: string } = {
      'High': 'priority-high',
      'Medium': 'priority-medium',
      'Low': 'priority-low'
    };
    return priorityMap[priority] || 'priority-none';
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

  formatTime(date: string | undefined): string {
    if (!date) return '';
    const d = new Date(date);
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
  }

  formatHours(hours: number | undefined): string {
    if (!hours || hours === 0) return '0h';
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
  }

  getCompletedSubtaskCount(task: Task): number {
    if (!task.subtasks) return 0;
    return task.subtasks.filter(s => s.isCompleted).length;
  }

  getSubtaskCount(task: Task): number {
    if (!task.subtasks) return 0;
    return task.subtasks.length;
  }

  getCommentCount(task: Task): number {
    if (!task.comments) return 0;
    return task.comments.length;
  }

  openCreateTaskForDate(date: Date): void {
    // Emit event to parent component to open create task modal
    this.createTaskRequested.emit(date);
  }

  openCreateEventForDate(date: Date): void {
    // Emit event to parent component to open create event modal
    this.createEventRequested.emit(date);
  }

  onProjectFilterChange(): void {
    this.loadData();
  }
}
