import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

export interface Subtask {
  id?: number;
  taskId?: number;
  name: string;
  isCompleted: boolean;
  displayOrder?: number;
  createdDate?: string;
}

export interface Task {
  id: number;
  projectId: number;
  taskCode?: string; // Unique task code like TASK-001
  taskTitle: string;
  taskDescription?: string;
  taskType: string;
  priority: string;
  status: string;
  assignedTo: number;
  assignedBy: number;
  dueDate?: string;
  startDate?: string;
  createdDate: string;
  completedDate?: string;
  
  // Review fields
  reviewStatus?: string;
  reviewerId?: number;
  reviewStartDate?: string;
  reviewEndDate?: string;
  reviewNotes?: string;
  
  // Additional tracking
  estimatedHours?: number;
  actualHours?: number;
  progressPercent?: number;
  
  // Subtasks
  subtasks?: Subtask[];
  
  // Recurring task fields
  isRecurring?: boolean;
  recurrenceType?: string;
  recurrenceConfig?: string;
  nextOccurrence?: string;
  parentTaskId?: number;
  
  // Relations
  assignee?: User;
  creator?: User;
  reviewer?: User;
  project?: Project;
  reviews?: TaskReview[];
  comments?: TaskComment[];
  history?: TaskHistory[];
}

export interface TaskReview {
  id: number;
  taskId: number;
  reviewerId: number;
  reviewStatus: 'Approved' | 'Rejected' | 'Changes Requested';
  reviewNotes?: string;
  codeQuality?: number;
  functionality?: number;
  standards?: number;
  documentation?: number;
  createdDate: string;
  reviewer?: User;
}

export interface TaskComment {
  id: number;
  taskId: number;
  userId: number;
  commentText: string;
  createdDate: string;
  user?: User;
}

export interface TaskHistory {
  id: number;
  taskId: number;
  fieldChanged: string;
  oldValue?: string;
  newValue?: string;
  changedBy: number;
  changedDate: string;
  user?: User;
}

export interface TimeLog {
  id: number;
  taskId: number;
  userId: number;
  description?: string;
  startTime: string; // DateTime as ISO string
  endTime?: string; // DateTime as ISO string (null if running)
  durationSeconds?: number; // Calculated duration in seconds (null if running)
  isRunning: boolean;
  createdDate: string;
  updatedDate?: string;
  user?: User;
  // Legacy fields for backward compatibility (deprecated)
  hoursSpent?: number;
  logDate?: string;
}

export interface CreateTimeLogDto {
  taskId: number;
  hoursSpent: number;
  logDate: string;
  description?: string;
}

export interface UpdateTaskStatusDto {
  status: TaskStatus;
  progressPercent?: number;
  comment?: string;
}

export interface CreateReviewDto {
  reviewStatus: 'Approved' | 'Rejected' | 'Changes Requested';
  reviewNotes?: string;
  codeQuality?: number;
  functionality?: number;
  standards?: number;
  documentation?: number;
}

export enum TaskStatus {
  SCHEDULED = 'Scheduled',
  IN_PROGRESS = 'In Progress',
  DONE = 'Done'
}

// Simplified interfaces for references
interface User {
  id: number;
  userName: string;
  email: string;
}

interface Project {
  id: number;
  projectName: string;
}

@Injectable({
  providedIn: 'root'
})
export class TaskService {
  constructor(private api: ApiService) {}

  getAll(projectId?: number): Observable<Task[]> {
    if (!projectId) {
      // Return empty array if no projectId provided
      // Backend requires projectId for tasks endpoint
      return new Observable(observer => {
        observer.next([]);
        observer.complete();
      });
    }
    return this.api.get<Task[]>(`tasks/${projectId}`);
  }

  getMyWorkTasks(): Observable<Task[]> {
    return this.api.get<Task[]>('tasks/my-work');
  }

  getById(id: number): Observable<Task> {
    return this.api.get<Task>(`tasks/get_by_id/${id}`);
  }

  create(task: Partial<Task>): Observable<Task> {
    console.log('TaskService: Creating task with data:', task);
    return this.api.post<Task>('tasks', task);
  }

  update(id: number, task: Partial<Task>): Observable<Task> {
    return this.api.patch<Task>(`tasks/${id}`, task);
  }

  delete(id: number): Observable<void> {
    return this.api.delete<void>(`tasks/${id}`);
  }

  addComment(taskId: number, commentText: string): Observable<any> {
    return this.api.post(`tasks/${taskId}/comments`, { commentText });
  }

  updateStatus(taskId: number, statusDto: UpdateTaskStatusDto): Observable<Task> {
    return this.api.put<Task>(`tasks/${taskId}/status`, statusDto);
  }

  createReview(taskId: number, reviewDto: CreateReviewDto): Observable<TaskReview> {
    return this.api.post<TaskReview>(`tasks/${taskId}/reviews`, reviewDto);
  }

  getReviews(taskId: number): Observable<TaskReview[]> {
    return this.api.get<TaskReview[]>(`tasks/${taskId}/reviews`);
  }

  assignReviewer(taskId: number, reviewerId: number): Observable<Task> {
    return this.api.put<Task>(`tasks/${taskId}/assign-reviewer`, { reviewerId });
  }

  getTasksByStatus(status: string, projectId?: number): Observable<Task[]> {
    const params = projectId ? { projectId } : undefined;
    return this.api.get<Task[]>(`tasks/by-status/${status}`, params);
  }

  getTaskHistory(taskId: number): Observable<TaskHistory[]> {
    return this.api.get<TaskHistory[]>(`tasks/${taskId}/history`);
  }

  createTimeLog(taskId: number, timeLogDto: CreateTimeLogDto): Observable<TimeLog> {
    return this.api.post<TimeLog>(`tasks/${taskId}/time-logs`, timeLogDto);
  }

  getTimeLogs(taskId: number): Observable<TimeLog[]> {
    return this.api.get<TimeLog[]>(`tasks/${taskId}/time-logs`);
  }

  startTimer(taskId: number, description?: string): Observable<TimeLog> {
    return this.api.post<TimeLog>(`tasks/${taskId}/time-logs/start`, {
      taskId,
      description
    });
  }

  stopTimer(taskId: number, description?: string): Observable<TimeLog> {
    return this.api.post<TimeLog>(`tasks/${taskId}/time-logs/stop`, {
      description
    });
  }

  getStatusTransitions(currentStatus: string): TaskStatus[] {
    // Fully-connected 3-state model, matching the backend's getValidStatusTransitions()
    const transitions: Record<string, TaskStatus[]> = {
      'Scheduled': [TaskStatus.IN_PROGRESS, TaskStatus.DONE],
      'In Progress': [TaskStatus.SCHEDULED, TaskStatus.DONE],
      'Done': [TaskStatus.SCHEDULED, TaskStatus.IN_PROGRESS],
    };

    // Bundle (chunk-5Y5HSTI7.js): an unknown or empty status offers all three statuses
    const allStatuses = [TaskStatus.SCHEDULED, TaskStatus.IN_PROGRESS, TaskStatus.DONE];
    return transitions[currentStatus] ?? allStatuses;
  }

  getStatusColor(status: string): string {
    const colors: Record<string, string> = {
      [TaskStatus.SCHEDULED]: '#3b82f6',
      [TaskStatus.IN_PROGRESS]: '#f59e0b',
      [TaskStatus.DONE]: '#10b981',
    };

    return colors[status] || '#6b7280';
  }

  getPriorityColor(priority: string): string {
    const colors: Record<string, string> = {
      'High': '#ef4444',
      'Medium': '#f59e0b',
      'Low': '#10b981',
    };

    return colors[priority] || '#6b7280';
  }
}
