import { Injectable, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { Observable, map, combineLatest } from 'rxjs';
import { AppState } from '../state';
import { selectPermissions, selectCurrentUser } from '../state/auth/auth.selectors';

@Injectable({
  providedIn: 'root'
})
export class PermissionService {
  private store = inject(Store<AppState>);

  /**
   * Get all permissions as observable
   */
  getPermissions$(): Observable<string[]> {
    return this.store.select(selectPermissions);
  }

  /**
   * Check if user has a specific permission
   * @param permissionCode Permission code to check (e.g., 'projects.create')
   * @returns Observable<boolean>
   */
  hasPermission(permissionCode: string): Observable<boolean> {
    return combineLatest([
      this.store.select(selectPermissions),
      this.store.select(selectCurrentUser)
    ]).pipe(
      map(([permissions, user]) => {
        // Check if user has the permission directly
        if (permissions.includes(permissionCode)) {
          return true;
        }

        return this.matchesFallback(permissionCode, permissions, user);
      })
    );
  }

  /**
   * Check if user has any of the specified permissions
   * @param permissionCodes Array of permission codes
   * @returns Observable<boolean>
   */
  hasAnyPermission(permissionCodes: string[]): Observable<boolean> {
    return this.store.select(selectPermissions).pipe(
      map(permissions => 
        permissionCodes.some(code => permissions.includes(code))
      )
    );
  }

  /**
   * Check if user has all of the specified permissions
   * @param permissionCodes Array of permission codes
   * @returns Observable<boolean>
   */
  hasAllPermissions(permissionCodes: string[]): Observable<boolean> {
    return this.store.select(selectPermissions).pipe(
      map(permissions => 
        permissionCodes.every(code => permissions.includes(code))
      )
    );
  }

  /**
   * Synchronous check (for guards/interceptors)
   * Note: This is less reactive, use Observable methods when possible
   */
  hasPermissionSync(permissionCode: string): boolean {
    let permissions: string[] = [];
    let user: any = null;
    
    this.store.select(selectPermissions).subscribe(p => permissions = p).unsubscribe();
    this.store.select(selectCurrentUser).subscribe(u => user = u).unsubscribe();
    
    if (permissions.includes(permissionCode)) {
      return true;
    }

    return this.matchesFallback(permissionCode, permissions, user);
  }

  /**
   * Fallback rules from the production bundle (chunk-YJJC63OR.js), used by hasPermission and hasPermissionSync.
   * "Elevated" = projects.manage, user.isOwner or role 'Owner'. members.* and projects.* keys stand in for each other:
   * - members.view                       <= projects.view, or elevated
   * - members.create / edit / delete     <= projects.addMembers, or elevated
   * - projects.view                      <= members.view, or elevated
   * - projects.addMembers                <= members.create / edit / delete, or elevated
   */
  private matchesFallback(permissionCode: string, permissions: string[], user: any): boolean {
    const elevated = permissions.includes('projects.manage') || user?.isOwner || user?.role === 'Owner';
    return !!(
      (permissionCode === 'members.view' && (permissions.includes('projects.view') || elevated)) ||
      ((permissionCode === 'members.create' || permissionCode === 'members.edit' || permissionCode === 'members.delete') &&
        (permissions.includes('projects.addMembers') || elevated)) ||
      (permissionCode === 'projects.view' && (permissions.includes('members.view') || elevated)) ||
      (permissionCode === 'projects.addMembers' &&
        (permissions.includes('members.create') || permissions.includes('members.edit') || permissions.includes('members.delete') || elevated))
    );
  }
}
