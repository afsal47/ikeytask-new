import { Injectable, signal, inject } from '@angular/core';
import { AuthService } from './auth.service';

export interface ActiveTimer {
  userId: number;
  taskId: number;
  taskTitle: string;
  taskCode?: string;
  startTime: Date;
}

@Injectable({
  providedIn: 'root'
})
export class TimerService {
  private readonly TIMER_STORAGE_PREFIX = 'activeTaskTimer_user_';
  private authService = inject(AuthService);

  // Signal to track active timer for current user
  private activeTimerSignal = signal<ActiveTimer | null>(null);

  constructor() {
    // Initialize from localStorage
    this.loadActiveTimer();
  }

  private getStorageKey(suffix: string): string {
    const userId = this.authService.getCurrentUser()?.id || 0;
    return `${this.TIMER_STORAGE_PREFIX}${userId}_${suffix}`;
  }

  private loadActiveTimer(): void {
    const userId = this.authService.getCurrentUser()?.id;
    if (!userId) return;

    const savedStartTime = localStorage.getItem(this.getStorageKey('startTime'));
    const savedTaskId = localStorage.getItem(this.getStorageKey('taskId'));
    const savedTaskTitle = localStorage.getItem(this.getStorageKey('taskTitle'));
    const savedTaskCode = localStorage.getItem(this.getStorageKey('taskCode'));

    if (savedStartTime && savedTaskId) {
      const startTime = new Date(savedStartTime);
      const now = new Date();
      const hoursSinceStart = (now.getTime() - startTime.getTime()) / (1000 * 60 * 60);

      // Only restore if timer is still valid (< 24 hours)
      if (hoursSinceStart < 24) {
        // Use saved title or show task ID if no title available
        const taskTitle = savedTaskTitle || `Task #${savedTaskId}`;
        
        this.activeTimerSignal.set({
          userId: userId,
          taskId: parseInt(savedTaskId),
          taskTitle: taskTitle,
          taskCode: savedTaskCode || undefined,
          startTime: startTime
        });
      } else {
        // Clear old timer
        this.clearTimer();
      }
    }
  }

  getActiveTimer(): ActiveTimer | null {
    return this.activeTimerSignal();
  }

  isTimerRunning(): boolean {
    return this.activeTimerSignal() !== null;
  }

  isTimerRunningForTask(taskId: number): boolean {
    const activeTimer = this.activeTimerSignal();
    const currentUserId = this.authService.getCurrentUser()?.id;
    
    return activeTimer !== null && 
           activeTimer.taskId === taskId && 
           activeTimer.userId === currentUserId;
  }

  startTimer(taskId: number, taskTitle: string, taskCode?: string): boolean {
    const currentUserId = this.authService.getCurrentUser()?.id;
    if (!currentUserId) return false;

    const activeTimer = this.activeTimerSignal();
    
    // Check if another timer is already running for THIS user
    if (activeTimer && activeTimer.userId === currentUserId && activeTimer.taskId !== taskId) {
      return false; // Cannot start, user already has a timer running on another task
    }

    const startTime = new Date();
    const timer: ActiveTimer = {
      userId: currentUserId,
      taskId,
      taskTitle,
      taskCode,
      startTime
    };

    // Save to localStorage with user-specific keys
    localStorage.setItem(this.getStorageKey('startTime'), startTime.toISOString());
    localStorage.setItem(this.getStorageKey('taskId'), taskId.toString());
    localStorage.setItem(this.getStorageKey('taskTitle'), taskTitle);
    if (taskCode) {
      localStorage.setItem(this.getStorageKey('taskCode'), taskCode);
    }

    // Update signal
    this.activeTimerSignal.set(timer);

    return true;
  }

  stopTimer(): void {
    this.clearTimer();
  }

  private clearTimer(): void {
    // Clear user-specific timer data
    localStorage.removeItem(this.getStorageKey('startTime'));
    localStorage.removeItem(this.getStorageKey('taskId'));
    localStorage.removeItem(this.getStorageKey('taskTitle'));
    localStorage.removeItem(this.getStorageKey('taskCode'));
    this.activeTimerSignal.set(null);
  }

  getTimerStartTime(taskId: number): Date | null {
    const activeTimer = this.activeTimerSignal();
    if (activeTimer && activeTimer.taskId === taskId) {
      return activeTimer.startTime;
    }
    return null;
  }
}
