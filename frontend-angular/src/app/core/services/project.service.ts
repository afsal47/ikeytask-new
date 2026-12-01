import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { map, catchError } from "rxjs/operators";
import { of } from "rxjs";
import { ApiService } from "./api.service";

export interface Permission {
  id: number;
  code: string;
  name: string;
  description?: string;
  category: string;
}

export interface Project {
  id: number;
  projectName: string;
  description?: string;
  startDate: string;
  endDate?: string;
  status: string;
  createdDate: string;
  // Project creator (Server's Project.createdBy). The bundle compares it with the current user for isProjectOwner().
  createdBy?: number;
  sprints?: Array<{
    id: number;
    sprintName: string;
    status: string;
    startDate: string;
    endDate: string;
  }>;
  members?: Array<{
    id: number;
    tenantId?: number;
    workspaceId?: number;
    projectId?: number;
    userId?: number;
    projectRoleId?: number;
    assignedDate?: string;
    status: string;
    user: {
      id: number;
      userName: string;
      email: string;
    };
    projectRole: {
      id: number;
      name: string;
      description?: string;
    };
  }>;
  _count?: {
    tasks: number;
    members: number;
    sprints: number;
  };
}

@Injectable({
  providedIn: "root",
})
export class ProjectService {
  constructor(private api: ApiService) {}

  getAll(): Observable<Project[]> {
    // Server's GET /projects returns a bare array (prisma findMany); accept { data: [...] } too,
    // matching the production bundle.
    return this.api.get<{ success: boolean; data: Project[]; count: number } | Project[]>("projects").pipe(
      map(response => {
        if (Array.isArray(response)) {
          return response;
        }
        if (response && typeof response === 'object' && 'data' in response && response.data !== undefined) {
          return Array.isArray(response.data) ? response.data : [];
        }
        console.warn('Unexpected response structure, returning empty array:', response);
        return [];
      }),
      catchError(error => {
        console.error('Error in getAll:', error);
        return of([]); // Return empty array on error
      })
    );
  }

  getById(id: number): Observable<Project> {
    return this.api.get<{ success: boolean; data: Project } | Project>(`projects/${id}`).pipe(
      map(response => {
        // Handle both wrapped and direct response formats
        if (response && 'data' in response) {
          return response.data;
        }
        // If response is directly a Project object
        return response as Project;
      }),
      catchError(error => {
        console.error('Error in getById:', error);
        throw error; // Re-throw to let component handle it
      })
    );
  }

  create(project: Partial<Project>): Observable<Project> {
    return this.api.post<Project>("projects", project);
  }

  update(id: number, project: Partial<Project>): Observable<Project> {
    return this.api.patch<Project>(`projects/${id}`, project);
  }

  delete(id: number): Observable<void> {
    return this.api.delete<void>(`projects/${id}`);
  }

  /** Permanent delete, as in the production bundle (chunk-WT6LSO2F.js): DELETE projects/:id/hard?workspaceId */
  hardDelete(id: number, workspaceId: number): Observable<void> {
    return this.api.delete<void>(`projects/${id}/hard?workspaceId=${workspaceId}`);
  }

  addMember(projectId: number, userId: number, projectRoleId: number): Observable<any> {
    return this.api.post(`projects/${projectId}/members`, { userId, projectRoleId });
  }

  removeMember(projectId: number, userId: number, projectRoleId?: number): Observable<any> {
    return this.api.delete(`projects/${projectId}/members`, { userId, projectRoleId });
  }

  /**
   * Change a member's project role: PATCH projects/:id/members/role { userId, projectRoleId }.
   * Matches the production bundle (chunk-WT6LSO2F.js). Server requires members.edit.
   */
  updateMemberRole(projectId: number, userId: number, projectRoleId: number): Observable<any> {
    return this.api.patch(`projects/${projectId}/members/role`, { userId, projectRoleId });
  }

  /**
   * Project members: GET projects/:id/members?workspaceId. Matches the production bundle (chunk-WT6LSO2F.js).
   */
  getProjectMembers(projectId: number, workspaceId?: number | null): Observable<any[]> {
    const params: { [key: string]: string } = {};
    if (workspaceId) {
      params['workspaceId'] = workspaceId.toString();
    }
    return this.api.get<any[]>(`projects/${projectId}/members`, params);
  }

  /**
   * Email suggestions for the invite form: GET projects/:id/invitations/suggestions (Server returns a list of emails).
   * Matches the production bundle (chunk-WT6LSO2F.js).
   */
  getInvitationEmailSuggestions(projectId: number): Observable<string[]> {
    return this.api.get<string[]>(`projects/${projectId}/invitations/suggestions`);
  }

  getProjectRoles(projectId: number): Observable<any[]> {
    // Bundle (chunk-WT6LSO2F.js): projectId is always sent
    const params = { projectId: projectId.toString() };
    return this.api.get(`projects/roles/available`, params);
  }

  createProjectRole(projectId: number, name: string, description?: string, displayOrder?: number): Observable<any> {
    return this.api.post(`projects/roles`, { projectId, name, description, displayOrder });
  }

  updateProjectRole(roleId: number, projectId: number, name: string, description?: string, displayOrder?: number): Observable<any> {
    return this.api.patch(`projects/roles/${roleId}?projectId=${projectId}`, { name, description, displayOrder });
  }

  deleteProjectRole(roleId: number, projectId: number): Observable<any> {
    return this.api.delete(`projects/roles/${roleId}?projectId=${projectId}`);
  }

  assignProjectRolePermissions(roleId: number, projectId: number, permissionIds: number[]): Observable<any> {
    return this.api.put(`projects/roles/${roleId}/permissions?projectId=${projectId}`, { permissionIds });
  }

  getProjectRolePermissions(roleId: number, projectId: number): Observable<any[]> {
    return this.api.get(`projects/roles/${roleId}/permissions`, { projectId: projectId.toString() });
  }

  /**
   * Effective permissions of the current user in this project: GET projects/:id/permissions?workspaceId.
   * Matches the production bundle (chunk-WT6LSO2F.js): returns res.permissions (or [] if it isn't an array),
   * and [] on error. Server answers { permissions: string[] }.
   */
  getProjectPermissions(projectId: number, workspaceId?: number | null): Observable<string[]> {
    const params: { [key: string]: string } = {};
    if (workspaceId) {
      params['workspaceId'] = workspaceId.toString();
    }
    return this.api.get<{ permissions: string[] }>(`projects/${projectId}/permissions`, params).pipe(
      map(res => (Array.isArray(res.permissions) ? res.permissions : [])),
      catchError(error => {
        console.error('Error in getProjectPermissions:', error);
        return of([]);
      })
    );
  }

  getAvailablePermissions(): Observable<any[]> {
    return this.api.get(`projects/permissions`);
  }

  // Legacy methods for backward compatibility (deprecated)
  addTeamLead(projectId: number, teamLeadId: number): Observable<any> {
    return this.api.post(`projects/${projectId}/team-leads`, { teamLeadId });
  }

  addDeveloper(projectId: number, developerId: number): Observable<any> {
    return this.api.post(`projects/${projectId}/developers`, { developerId });
  }

  getByWorkspace(workspaceId: number): Observable<Project[]> {
    // Use the new RESTful endpoint: GET /api/workspaces/:workspaceId/projects
    return this.api.get<{ success: boolean; data: Project[]; count: number }>(`workspaces/${workspaceId}/projects`).pipe(
      map(response => {
        // The API always returns { success: true, data: Project[], count: number }
        if (response && response.data !== undefined) {
          const data = Array.isArray(response.data) ? response.data : [];
          return data;
        }
        
        console.warn('Unexpected response structure, returning empty array:', response);
        return [];
      }),
      catchError(error => {
        console.error('Error in getByWorkspace:', error);
        return of([]); // Return empty array on error
      })
    );
  }

  // Project invitation methods
  createInvitation(projectId: number, email: string, projectRoleId?: number, workspaceRoleId?: number): Observable<any> {
    return this.api.post(`projects/${projectId}/invitations`, {
      email,
      projectRoleId: projectRoleId || null,
      workspaceRoleId: workspaceRoleId || null
    });
  }

  getInvitations(projectId: number): Observable<any[]> {
    return this.api.get<any[]>(`projects/${projectId}/invitations`);
  }

  acceptInvitation(token: string): Observable<any> {
    return this.api.post<any>(`projects/invitations/${token}/accept`, {});
  }

  cancelInvitation(invitationId: number): Observable<any> {
    return this.api.delete<any>(`projects/invitations/${invitationId}`);
  }
}
