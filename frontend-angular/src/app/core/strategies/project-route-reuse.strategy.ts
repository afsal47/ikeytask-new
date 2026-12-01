import { ActivatedRouteSnapshot, DetachedRouteHandle, RouteReuseStrategy } from '@angular/router';

/**
 * Route reuse strategy of the production bundle (main-QQUCZV4L.js, class `H`, provided as RouteReuseStrategy).
 * A route is reused while its nearest `id` route param (looked up through the parents) stays the same, so switching
 * between the project-detail tabs (/projects/:id, /projects/:id/todos, ...) keeps the same ProjectDetailComponent.
 * Otherwise it falls back to Angular's default rule (same routeConfig). Nothing is detached or stored.
 *
 * Note: in Recovered's route tables only the project-detail routes have `:id` siblings, and they all load
 * ProjectDetailComponent, so reusing on an equal id never keeps a different component on screen.
 */
export class ProjectRouteReuseStrategy implements RouteReuseStrategy {
  shouldDetach(_route: ActivatedRouteSnapshot): boolean {
    return false;
  }

  store(_route: ActivatedRouteSnapshot, _handle: DetachedRouteHandle | null): void {}

  shouldAttach(_route: ActivatedRouteSnapshot): boolean {
    return false;
  }

  retrieve(_route: ActivatedRouteSnapshot): DetachedRouteHandle | null {
    return null;
  }

  shouldReuseRoute(future: ActivatedRouteSnapshot, curr: ActivatedRouteSnapshot): boolean {
    const futureId = this.getProjectId(future);
    const currId = this.getProjectId(curr);
    if (futureId && currId && futureId === currId) {
      return true;
    }
    return future.routeConfig === curr.routeConfig;
  }

  private getProjectId(route: ActivatedRouteSnapshot): string | null {
    let current: ActivatedRouteSnapshot | null = route;
    while (current) {
      const id = current.paramMap.get('id');
      if (id) {
        return id;
      }
      current = current.parent;
    }
    return null;
  }
}
