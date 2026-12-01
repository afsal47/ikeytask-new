import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

export interface ShiftTemplate {
  id: number;
  tenantId: number;
  workspaceId?: number;
  shiftName: string;
  shiftCode: string;
  description?: string;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  workingDays: string; // "1,2,3,4,5"
  timezone?: string;
  breakStartTime?: string;
  breakEndTime?: string;
  status: string;
  isDefault: boolean;
  createdDate: string;
  updatedDate?: string;
}

export interface UserShift {
  id: number;
  tenantId: number;
  workspaceId: number;
  userId: number;
  shiftTemplateId: number;
  startDate: string;
  endDate?: string;
  overrideStartTime?: string;
  overrideEndTime?: string;
  status: string;
  assignedBy: number;
  createdDate: string;
  updatedDate?: string;
  shiftTemplate?: ShiftTemplate;
  user?: {
    id: number;
    userName: string;
    email: string;
  };
}

export interface ShiftException {
  id: number;
  tenantId: number;
  workspaceId: number;
  userId: number;
  exceptionDate: string;
  startTime?: string; // NULL = closed day
  endTime?: string; // NULL = closed day
  reason?: string;
  notes?: string;
  status: string;
  createdBy: number;
  createdDate: string;
  updatedDate?: string;
  user?: {
    id: number;
    userName: string;
    email: string;
  };
}

export interface CreateShiftTemplateDto {
  workspaceId?: number;
  shiftName: string;
  shiftCode: string;
  description?: string;
  startTime: string;
  endTime: string;
  workingDays: string;
  timezone?: string;
  breakStartTime?: string;
  breakEndTime?: string;
  isDefault?: boolean;
}

export interface UpdateShiftTemplateDto {
  shiftName?: string;
  description?: string;
  startTime?: string;
  endTime?: string;
  workingDays?: string;
  timezone?: string;
  breakStartTime?: string;
  breakEndTime?: string;
  isDefault?: boolean;
  status?: string;
}

export interface CreateUserShiftDto {
  workspaceId: number;
  userId: number;
  shiftTemplateId: number;
  startDate: string;
  endDate?: string;
  overrideStartTime?: string;
  overrideEndTime?: string;
}

export interface UpdateUserShiftDto {
  shiftTemplateId?: number;
  startDate?: string;
  endDate?: string;
  overrideStartTime?: string;
  overrideEndTime?: string;
  status?: string;
}

export interface CreateShiftExceptionDto {
  workspaceId: number;
  userId: number;
  exceptionDate: string;
  startTime?: string;
  endTime?: string;
  reason?: string;
  notes?: string;
}

export interface UpdateShiftExceptionDto {
  exceptionDate?: string;
  startTime?: string;
  endTime?: string;
  reason?: string;
  notes?: string;
  status?: string;
}

export interface CurrentShiftInfo {
  userShift: UserShift;
  effectiveTimes: {
    startTime: string;
    endTime: string;
    workingDays: number[];
    timezone: string;
    breakStartTime?: string;
    breakEndTime?: string;
    isClosed: boolean;
  };
  canStartTimer: boolean;
  validationResult: {
    valid: boolean;
    reason?: string;
    nextAvailableTime?: string;
  };
}

@Injectable({
  providedIn: 'root'
})
export class ShiftService {
  constructor(private api: ApiService) {}

  // ============================================
  // SHIFT TEMPLATE METHODS
  // ============================================

  getShiftTemplates(workspaceId?: number): Observable<ShiftTemplate[]> {
    return this.api.get<ShiftTemplate[]>('shifts/templates', { workspaceId });
  }

  createShiftTemplate(data: CreateShiftTemplateDto): Observable<ShiftTemplate> {
    return this.api.post<ShiftTemplate>('shifts/templates', data);
  }

  getShiftTemplateById(id: number): Observable<ShiftTemplate> {
    return this.api.get<ShiftTemplate>(`shifts/templates/${id}`);
  }

  updateShiftTemplate(id: number, data: UpdateShiftTemplateDto): Observable<ShiftTemplate> {
    return this.api.put<ShiftTemplate>(`shifts/templates/${id}`, data);
  }

  deleteShiftTemplate(id: number): Observable<void> {
    return this.api.delete<void>(`shifts/templates/${id}`);
  }

  // ============================================
  // USER SHIFT METHODS
  // ============================================

  getUserShifts(workspaceId?: number, userId?: number): Observable<UserShift[]> {
    return this.api.get<UserShift[]>('shifts/user-shifts', { workspaceId, userId });
  }

  createUserShift(data: CreateUserShiftDto): Observable<UserShift> {
    return this.api.post<UserShift>('shifts/user-shifts', data);
  }

  getUserShiftById(id: number): Observable<UserShift> {
    return this.api.get<UserShift>(`shifts/user-shifts/${id}`);
  }

  updateUserShift(id: number, data: UpdateUserShiftDto): Observable<UserShift> {
    return this.api.put<UserShift>(`shifts/user-shifts/${id}`, data);
  }

  deleteUserShift(id: number): Observable<void> {
    return this.api.delete<void>(`shifts/user-shifts/${id}`);
  }

  getCurrentShift(userId: number, workspaceId: number): Observable<CurrentShiftInfo> {
    return this.api.get<CurrentShiftInfo>(`shifts/users/${userId}/current`, { workspaceId });
  }

  // ============================================
  // SHIFT EXCEPTION METHODS
  // ============================================

  getShiftExceptions(workspaceId?: number, userId?: number, date?: string): Observable<ShiftException[]> {
    return this.api.get<ShiftException[]>('shifts/exceptions', { workspaceId, userId, date });
  }

  createShiftException(data: CreateShiftExceptionDto): Observable<ShiftException> {
    return this.api.post<ShiftException>('shifts/exceptions', data);
  }

  getShiftExceptionById(id: number): Observable<ShiftException> {
    return this.api.get<ShiftException>(`shifts/exceptions/${id}`);
  }

  updateShiftException(id: number, data: UpdateShiftExceptionDto): Observable<ShiftException> {
    return this.api.put<ShiftException>(`shifts/exceptions/${id}`, data);
  }

  deleteShiftException(id: number): Observable<void> {
    return this.api.delete<void>(`shifts/exceptions/${id}`);
  }
}

