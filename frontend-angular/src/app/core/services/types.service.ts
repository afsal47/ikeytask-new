import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

export interface WorkstationTaskType {
  id: number;
  tenantId: number;
  name: string;
  colorCode: string;
  icon?: string;
  isEnabled: boolean;
  displayOrder: number;
  createdDate: string;
}

export interface WorkstationEventType {
  id: number;
  tenantId: number;
  name: string;
  colorCode: string;
  icon?: string;
  isEnabled: boolean;
  displayOrder: number;
  createdDate: string;
}

export interface ProjectTaskType {
  id: number;
  tenantId: number;
  projectId: number;
  name: string;
  colorCode: string;
  icon?: string;
  isEnabled: boolean;
  inheritedFromWorkstation: boolean;
  displayOrder: number;
  createdDate: string;
}

export interface ProjectEventType {
  id: number;
  tenantId: number;
  projectId: number;
  name: string;
  colorCode: string;
  icon?: string;
  isEnabled: boolean;
  inheritedFromWorkstation: boolean;
  displayOrder: number;
  createdDate: string;
}

export interface CreateWorkstationTypeDto {
  name: string;
  colorCode: string;
  icon?: string;
  isEnabled?: boolean;
  displayOrder?: number;
}

export interface UpdateWorkstationTypeDto {
  name?: string;
  colorCode?: string;
  icon?: string;
  isEnabled?: boolean;
  displayOrder?: number;
}

export interface CreateProjectTypeDto {
  projectId: number;
  name: string;
  colorCode: string;
  icon?: string;
  isEnabled?: boolean;
  inheritedFromWorkstation?: boolean;
  displayOrder?: number;
}

export interface UpdateProjectTypeDto {
  name?: string;
  colorCode?: string;
  icon?: string;
  isEnabled?: boolean;
  inheritedFromWorkstation?: boolean;
  displayOrder?: number;
}

@Injectable({
  providedIn: 'root'
})
export class TypesService {
  constructor(private api: ApiService) {}

  // ============================================
  // WORKSTATION TASK TYPES
  // ============================================

  getWorkstationTaskTypes(): Observable<WorkstationTaskType[]> {
    return this.api.get<WorkstationTaskType[]>('types/workstation/tasks');
  }

  createWorkstationTaskType(dto: CreateWorkstationTypeDto): Observable<WorkstationTaskType> {
    return this.api.post<WorkstationTaskType>('types/workstation/tasks', dto);
  }

  updateWorkstationTaskType(id: number, dto: UpdateWorkstationTypeDto): Observable<WorkstationTaskType> {
    return this.api.put<WorkstationTaskType>(`types/workstation/tasks/${id}`, dto);
  }

  deleteWorkstationTaskType(id: number): Observable<void> {
    return this.api.delete<void>(`types/workstation/tasks/${id}`);
  }

  // ============================================
  // WORKSTATION EVENT TYPES
  // ============================================

  getWorkstationEventTypes(): Observable<WorkstationEventType[]> {
    return this.api.get<WorkstationEventType[]>('types/workstation/events');
  }

  createWorkstationEventType(dto: CreateWorkstationTypeDto): Observable<WorkstationEventType> {
    return this.api.post<WorkstationEventType>('types/workstation/events', dto);
  }

  updateWorkstationEventType(id: number, dto: UpdateWorkstationTypeDto): Observable<WorkstationEventType> {
    return this.api.put<WorkstationEventType>(`types/workstation/events/${id}`, dto);
  }

  deleteWorkstationEventType(id: number): Observable<void> {
    return this.api.delete<void>(`types/workstation/events/${id}`);
  }

  // ============================================
  // PROJECT TASK TYPES
  // ============================================

  getProjectTaskTypes(projectId: number): Observable<ProjectTaskType[]> {
    return this.api.get<ProjectTaskType[]>(`types/project/${projectId}/tasks`);
  }

  createProjectTaskType(dto: CreateProjectTypeDto): Observable<ProjectTaskType> {
    return this.api.post<ProjectTaskType>('types/project/tasks', dto);
  }

  updateProjectTaskType(id: number, dto: UpdateProjectTypeDto): Observable<ProjectTaskType> {
    return this.api.put<ProjectTaskType>(`types/project/tasks/${id}`, dto);
  }

  deleteProjectTaskType(id: number): Observable<void> {
    return this.api.delete<void>(`types/project/tasks/${id}`);
  }

  // ============================================
  // PROJECT EVENT TYPES
  // ============================================

  getProjectEventTypes(projectId: number): Observable<ProjectEventType[]> {
    return this.api.get<ProjectEventType[]>(`types/project/${projectId}/events`);
  }

  createProjectEventType(dto: CreateProjectTypeDto): Observable<ProjectEventType> {
    return this.api.post<ProjectEventType>('types/project/events', dto);
  }

  updateProjectEventType(id: number, dto: UpdateProjectTypeDto): Observable<ProjectEventType> {
    return this.api.put<ProjectEventType>(`types/project/events/${id}`, dto);
  }

  deleteProjectEventType(id: number): Observable<void> {
    return this.api.delete<void>(`types/project/events/${id}`);
  }

  // ============================================
  // BATCH OPERATIONS
  // ============================================

  batchUpdateWorkstationTypes(data: {
    taskTypes: Array<{ id?: number; name: string; colorCode: string; icon?: string; isEnabled: boolean; displayOrder: number }>;
    eventTypes: Array<{ id?: number; name: string; colorCode: string; icon?: string; isEnabled: boolean; displayOrder: number }>;
  }): Observable<{ taskTypes: WorkstationTaskType[]; eventTypes: WorkstationEventType[] }> {
    return this.api.post<{ taskTypes: WorkstationTaskType[]; eventTypes: WorkstationEventType[] }>(
      'types/workstation/batch',
      data
    );
  }

  // ============================================
  // UTILITY METHODS
  // ============================================

  initializeProjectTypes(projectId: number): Observable<{ taskTypes: ProjectTaskType[]; eventTypes: ProjectEventType[] }> {
    return this.api.post<{ taskTypes: ProjectTaskType[]; eventTypes: ProjectEventType[] }>(
      `types/project/${projectId}/initialize`,
      {}
    );
  }
}
