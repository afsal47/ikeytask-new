import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

export interface ProjectAnalysis {
  project: {
    id: number;
    projectName: string;
    description?: string;
    status: string;
    startDate: string;
    endDate?: string;
    createdDate: string;
    creator: {
      id: number;
      userName: string;
      email: string;
    };
    members: Array<{
      id: number;
      userId: number;
      projectRoleId: number;
      user: {
        id: number;
        userName: string;
        email: string;
      };
      projectRole: {
        id: number;
        name: string;
      };
    }>;
  };
  statistics: {
    totalTasks: number;
    completedTasks: number;
    inProgressTasks: number;
    backlogTasks: number;
    inReviewTasks: number;
    completionRate: number;
    totalTimeHours: number;
    estimatedHours: number;
    actualHours: number;
    timeDifference: number;
  };
  distributions: {
    status: {
      // Matches Server's reports.service statusDistribution keys.
      Scheduled: number;
      'In Progress': number;
      Done: number;
    };
    priority: {
      High: number;
      Medium: number;
      Low: number;
      None: number;
    };
  };
  timeAnalysis: {
    timePerUser: Array<{
      userName: string;
      hours: number;
      tasks: number;
    }>;
    totalTimeSeconds: number;
    totalTimeHours: number;
  };
  progress: {
    daysSinceStart: number;
    totalDays: number | null;
    progressPercentage: number | null;
    isOnTrack: boolean | null;
  };
  recentActivity: {
    tasksUpdated: number;
    period: string;
  };
}

export interface AllProjectsAnalysis {
  summary: {
    totalProjects: number;
    activeProjects: number;
    completedProjects: number;
    archivedProjects: number;
    totalTasks: number;
    totalCompletedTasks: number;
    overallCompletionRate: number;
    totalEstimatedHours: number;
    totalActualHours: number;
    totalTimeSpent: number;
    timeDifference: number;
  };
  projects: Array<{
    id: number;
    projectName: string;
    status: string;
    totalTasks: number;
    completedTasks: number;
    completionRate: number;
    estimatedHours: number;
    actualHours: number;
    timeSpent: number;
    membersCount: number;
  }>;
}

export interface TimeAnalysis {
  projectId: number;
  projectName: string;
  period: 'daily' | 'weekly' | 'monthly';
  totalLogs: number;
  totalHours: number;
  breakdown: Array<{
    period: string;
    hours: number;
    logs: number;
  }>;
}

export interface TaskTimeAnalysis {
  projectId: number;
  projectName: string;
  dateRange: {
    startDate: string | null;
    endDate: string | null;
  };
  summary: {
    totalTasks: number;
    excellentCount: number;
    goodCount: number;
    fairCount: number;
    poorCount: number;
    noEstimateCount: number;
    totalEstimatedHours: number;
    totalActualHours: number;
    totalDifference: number;
    averageEfficiency: number;
  };
  tasks: Array<{
    id: number;
    taskCode: string;
    taskTitle: string;
    assignedTo: number;
    assignee: {
      id: number;
      userName: string;
      email: string;
    };
    completedDate: string | null;
    estimatedHours: number;
    actualHours: number;
    difference: number;
    differencePercent: number;
    grade: string;
    status: string;
  }>;
}

@Injectable({
  providedIn: 'root',
})
export class ReportsService {
  constructor(private api: ApiService) {}

  getAllProjectsAnalysis(): Observable<AllProjectsAnalysis> {
    return this.api.get<AllProjectsAnalysis>('reports/projects');
  }

  getProjectAnalysis(projectId: number): Observable<ProjectAnalysis> {
    return this.api.get<ProjectAnalysis>(`reports/projects/${projectId}`);
  }

  getTimeAnalysis(
    projectId: number,
    period: 'daily' | 'weekly' | 'monthly' = 'daily'
  ): Observable<TimeAnalysis> {
    return this.api.get<TimeAnalysis>(`reports/projects/${projectId}/time?period=${period}`);
  }

  getTaskTimeAnalysis(
    projectId: number,
    startDate?: string,
    endDate?: string
  ): Observable<TaskTimeAnalysis> {
    let url = `reports/projects/${projectId}/tasks`;
    const params: string[] = [];
    if (startDate) params.push(`startDate=${startDate}`);
    if (endDate) params.push(`endDate=${endDate}`);
    if (params.length > 0) url += '?' + params.join('&');
    return this.api.get<TaskTimeAnalysis>(url);
  }

  getEmployeeTaskAnalysis(
    projectId: number,
    userId: number,
    startDate?: string,
    endDate?: string
  ): Observable<TaskTimeAnalysis> {
    let url = `reports/projects/${projectId}/tasks?userId=${userId}`;
    const params: string[] = [`userId=${userId}`];
    if (startDate) params.push(`startDate=${startDate}`);
    if (endDate) params.push(`endDate=${endDate}`);
    if (params.length > 0) url += '?' + params.join('&');
    return this.api.get<TaskTimeAnalysis>(url);
  }
}

