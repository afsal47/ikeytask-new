import { Directive, Input, TemplateRef, ViewContainerRef, OnInit, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { PermissionService } from '../services/permission.service';

@Directive({
  selector: '[hasAllPermissions]',
  standalone: true
})
export class HasAllPermissionsDirective implements OnInit, OnDestroy {
  private permissionCodes: string[] = [];
  private subscription?: Subscription;

  @Input() set hasAllPermissions(permissions: string | string[]) {
    this.permissionCodes = Array.isArray(permissions) ? permissions : [permissions];
    this.checkPermission();
  }

  constructor(
    private templateRef: TemplateRef<any>,
    private viewContainer: ViewContainerRef,
    private permissionService: PermissionService
  ) {}

  ngOnInit(): void {
    this.checkPermission();
  }

  private checkPermission(): void {
    if (!this.permissionCodes || this.permissionCodes.length === 0) {
      this.viewContainer.clear();
      return;
    }

    if (this.subscription) {
      this.subscription.unsubscribe();
    }

    this.subscription = this.permissionService.hasAllPermissions(this.permissionCodes).subscribe(
      hasPermission => {
        // Always clear first to prevent duplicates
        this.viewContainer.clear();
        if (hasPermission) {
          this.viewContainer.createEmbeddedView(this.templateRef);
        }
      }
    );
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
}

