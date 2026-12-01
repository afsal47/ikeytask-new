import { Injectable, inject } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, Router } from '@angular/router';
import { Observable, map, take } from 'rxjs';
import { PermissionService } from '../services/permission.service';

@Injectable({
  providedIn: 'root'
})
export class PermissionGuard implements CanActivate {
  private permissionService = inject(PermissionService);
  private router = inject(Router);

  canActivate(route: ActivatedRouteSnapshot): Observable<boolean> {
    const requiredPermission = route.data['permission'] as string;
    const requiredPermissions = route.data['permissions'] as string[];
    const requireAll = route.data['requireAll'] as boolean || false;

    if (!requiredPermission && !requiredPermissions) {
      // No permission required, allow access
      return new Observable(observer => {
        observer.next(true);
        observer.complete();
      });
    }

    const permissionsToCheck = requiredPermissions || [requiredPermission];

    const check$ = requireAll
      ? this.permissionService.hasAllPermissions(permissionsToCheck)
      : this.permissionService.hasAnyPermission(permissionsToCheck);

    return check$.pipe(
      take(1),
      map(hasPermission => {
        if (!hasPermission) {
          // Redirect to dashboard or show error
          this.router.navigate(['/dashboard']);
          return false;
        }
        return true;
      })
    );
  }
}

