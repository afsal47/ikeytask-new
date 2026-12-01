import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import { ApiService } from './api.service';

export interface ProjectTodo {
  id: number;
  projectId: number;
  title: string;
  description?: string;
  priority?: 'High' | 'Medium' | 'Low';
  status: 'Pending' | 'In Progress' | 'Completed' | 'Converted';
  assignedTo?: number;
  convertedToTaskId?: number;
  order: number;
  createdBy: number;
  createdDate: string;
  updatedDate: string;
  assignedUser?: {
    id: number;
    userName: string;
    email: string;
  };
  creator?: {
    id: number;
    userName: string;
    email: string;
  };
  convertedToTask?: {
    id: number;
    taskCode: string;
    taskTitle: string;
  };
}

export interface CreateProjectTodoDto {
  projectId: number;
  title: string;
  description?: string;
  priority?: 'High' | 'Medium' | 'Low';
  assignedTo?: number;
  order?: number;
}

export interface UpdateProjectTodoDto {
  title?: string;
  description?: string;
  priority?: 'High' | 'Medium' | 'Low';
  status?: 'Pending' | 'In Progress' | 'Completed' | 'Converted';
  assignedTo?: number;
  order?: number;
}

export interface ConvertTodosDto {
  todoIds: number[];
  taskData: {
    taskTitle: string;
    taskDescription?: string;
    taskType?: string;
    priority?: 'High' | 'Medium' | 'Low';
    assignedTo?: number;
    dueDate?: string;
    startDate?: string;
  };
}

@Injectable({
  providedIn: 'root',
})
export class TodoService {
  constructor(private api: ApiService) {}

  getByProject(projectId: number, includeConverted: boolean = false): Observable<ProjectTodo[]> {
    const params: any = {};
    if (includeConverted) {
      params.includeConverted = 'true';
    }
    console.log('[TodoService] getByProject called:', { projectId, includeConverted, params });
    return this.api.get<ProjectTodo[]>(`projects/${projectId}/todos`, params).pipe(
      map(response => {
        console.log('[TodoService] getByProject response:', response);
        return Array.isArray(response) ? response : [];
      }),
      catchError(error => {
        console.error('[TodoService] Error fetching todos:', error);
        return of([]);
      })
    );
  }

  getById(projectId: number, todoId: number): Observable<ProjectTodo> {
    return this.api.get<ProjectTodo>(`projects/${projectId}/todos/${todoId}`);
  }

  create(projectId: number, todo: CreateProjectTodoDto): Observable<ProjectTodo> {
    return this.api.post<ProjectTodo>(`projects/${projectId}/todos`, {
      ...todo,
      projectId,
    });
  }

  update(projectId: number, todoId: number, todo: UpdateProjectTodoDto): Observable<ProjectTodo> {
    return this.api.patch<ProjectTodo>(`projects/${projectId}/todos/${todoId}`, todo);
  }

  delete(projectId: number, todoId: number): Observable<void> {
    return this.api.delete<void>(`projects/${projectId}/todos/${todoId}`);
  }

  convertToTask(projectId: number, convertDto: ConvertTodosDto): Observable<{ task: any; convertedTodos: ProjectTodo[] }> {
    return this.api.post<{ task: any; convertedTodos: ProjectTodo[] }>(
      `projects/${projectId}/todos/convert`,
      convertDto
    );
  }
}

