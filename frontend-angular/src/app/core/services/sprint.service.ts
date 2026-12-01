import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@environments/environment';

export interface Sprint {
  id: number;
  projectId: number;
  sprintName: string;
  sprintDescription?: string;
  startDate: string;
  endDate: string;
  status: string; // Planning, Active, Completed
  createdDate: string;
  project?: any;
  sprintTasks?: any[];
}

export interface CreateSprintDto {
  projectId: number;
  sprintName: string;
  sprintDescription?: string;
  startDate: string;
  endDate: string;
  status?: string;
}

export interface UpdateSprintDto {
  sprintName?: string;
  sprintDescription?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
}

@Injectable({
  providedIn: 'root'
})
export class SprintService {
  private apiUrl = `${environment.apiUrl}/sprints`;

  constructor(private http: HttpClient) {}

  getAllSprints(projectId?: number): Observable<Sprint[]> {
    let params: any = {};
    if (projectId) {
      params.projectId = projectId.toString();
    }
    return this.http.get<Sprint[]>(this.apiUrl, projectId ? { params } : undefined);
  }

  getSprint(id: number): Observable<Sprint> {
    return this.http.get<Sprint>(`${this.apiUrl}/${id}`);
  }

  createSprint(sprintData: CreateSprintDto): Observable<Sprint> {
    return this.http.post<Sprint>(this.apiUrl, sprintData);
  }

  updateSprint(id: number, sprintData: UpdateSprintDto): Observable<Sprint> {
    return this.http.patch<Sprint>(`${this.apiUrl}/${id}`, sprintData);
  }

  deleteSprint(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  addTaskToSprint(sprintId: number, taskId: number, storyPoints?: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/${sprintId}/tasks`, { taskId, storyPoints });
  }

  removeTaskFromSprint(sprintId: number, taskId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${sprintId}/tasks/${taskId}`);
  }

  getSprintTasks(sprintId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/${sprintId}/tasks`);
  }
}
