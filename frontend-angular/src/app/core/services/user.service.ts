import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@environments/environment';

export interface Role {
  id: number;
  name: string;
  description?: string;
  status: string;
}

export interface User {
  id: number;
  userName: string;
  email: string;
  role?: Role;
  roleId?: number;
  workspaceRole?: Role;
  isOwner?: boolean;
  status: string;
  createdDate: string;
}

export interface CreateUserDto {
  userName: string;
  email: string;
  password: string;
  roleId: number;
}

export interface UpdateUserDto {
  userName?: string;
  email?: string;
  password?: string;
  roleId?: number;
  status?: string;
}

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private apiUrl = `${environment.apiUrl}/users`;

  constructor(private http: HttpClient) {}

  getAllUsers(): Observable<User[]> {
    return this.http.get<User[]>(this.apiUrl);
  }

  getUser(id: number): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/${id}`);
  }

  createUser(userData: CreateUserDto): Observable<User> {
    return this.http.post<User>(this.apiUrl, userData);
  }

  updateUser(id: number, userData: UpdateUserDto): Observable<User> {
    return this.http.patch<User>(`${this.apiUrl}/${id}`, userData);
  }

  deleteUser(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  getAvailableRoles(): Observable<Role[]> {
    return this.http.get<Role[]>(`${this.apiUrl}/roles/available`);
  }

  updateUserWorkspaceRole(userId: number, workspaceId: number, roleId: number | null): Observable<User> {
    return this.http.patch<User>(`${this.apiUrl}/${userId}/workspaces/${workspaceId}`, { roleId });
  }
}
