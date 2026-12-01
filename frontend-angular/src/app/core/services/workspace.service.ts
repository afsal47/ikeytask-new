import { Injectable } from "@angular/core";
import { ApiService } from "./api.service";
import { Project } from "./project.service";
import { User } from "./auth.service";
import { Task } from "./task.service";
import { Sprint } from "./sprint.service";
import {  Observable } from "rxjs";

export interface Workspace {
  id: number;
  tenantId: number;
  ownerId?: number;
  // Read by the layout as in the production bundle (chunk-HCILUE5N.js): `isOwner ?? false`.
  isOwner?: boolean;
  workspaceCode: string;
  workspaceName: string;
  description?: string;
  status: string;
  subscriptionTier?: string;
  maxProjects?: number;
  maxStorageMB?: number;
  currentStorageMB?: number;
  settings?: string;
  createdDate: string;
  updatedDate: string;

  // Relations
  //   tenant               Tenant             @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  users?: User[];
  projects?: Project[];
  //   projectTeamLeads     ProjectTeamLead[]
  //   projectDevelopers    ProjectDeveloper[]
  tasks?: Task[];
  //   taskBlockers         TaskBlocker[]
  //   taskComments         TaskComment[]
  //   taskReviews          TaskReview[]
  sprints?: Sprint[];
  //   sprintTasks          SprintTask[]
  //   timeLogs             TimeLog[]
  //   taskHistory          TaskHistory[]
  //   workstationTaskTypes WorkstationTaskType[]
  //   workstationEventTypes WorkstationEventType[]
  //   projectTaskTypes     ProjectTaskType[]
  //   projectEventTypes    ProjectEventType[]
  //   taskAttachments      TaskAttachment[]
}

@Injectable({
  providedIn: "root",
})
export class WorkspaceService {
  constructor(private api: ApiService) {}

  getByTenant(tenantId: number): Observable<Workspace[]> {
    return this.api.get<Workspace[]>(`workspaces/${tenantId}`);
  }

  getById(id: number): Observable<Workspace> {
    return this.api.get<Workspace>(`workspaces/by-id/${id}`);
  }

  create(workspace: Partial<Workspace>): Observable<Workspace> {
    return this.api.post<Workspace>('workspaces', workspace);
  }

  update(id: number, workspace: Partial<Workspace>): Observable<Workspace> {
    return this.api.patch<Workspace>(`workspaces/${id}`, workspace);
  }

  delete(id: number): Observable<void> {
    return this.api.delete<void>(`workspaces/${id}`);
  }

  // New workspace management methods
  getDetails(id: number): Observable<any> {
    return this.api.get<any>(`workspaces/${id}/details`);
  }

  leaveWorkspace(id: number): Observable<any> {
    return this.api.post<any>(`workspaces/${id}/leave`, {});
  }

  dismissWorkspace(id: number): Observable<any> {
    return this.api.delete<any>(`workspaces/${id}/dismiss`);
  }

  // Invitation methods
  createInvitation(workspaceId: number, email: string, roleId?: number): Observable<any> {
    return this.api.post<any>(`workspaces/${workspaceId}/invitations`, {
      email,
      roleId: roleId || null
    });
  }

  getInvitations(workspaceId: number): Observable<any[]> {
    return this.api.get<any[]>(`workspaces/${workspaceId}/invitations`);
  }

  acceptInvitation(token: string): Observable<any> {
    return this.api.post<any>(`workspaces/invitations/${token}/accept`, {});
  }

  cancelInvitation(invitationId: number): Observable<any> {
    return this.api.delete<any>(`workspaces/invitations/${invitationId}`);
  }
}
