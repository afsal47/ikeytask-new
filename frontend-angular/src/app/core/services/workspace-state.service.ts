import { Injectable, signal, effect } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class WorkspaceStateService {
  // Signal to store the active workspace ID
  activeWorkspaceId = signal<number | null>(null);

  // Whether the current user owns the active workspace. Matches the production bundle (chunk-A2PEQTN4.js):
  // starts as true and is set by the layout from the workspace's isOwner. Production uses it for the owner-only
  // UI (Shifts menu item, create-project button, shift action buttons).
  activeWorkspaceIsOwner = signal<boolean>(true);

  constructor() {
    // Track changes to activeWorkspaceId
    effect(() => {
      const workspaceId = this.activeWorkspaceId();
      console.log('Active Workspace ID changed:', workspaceId);
    });
  }

  /**
   * Set the active workspace ID
   * @param workspaceId The workspace ID to set as active
   * @param isOwner Whether the current user owns this workspace (defaults to true, as in the bundle)
   */
  setActiveWorkspace(workspaceId: number, isOwner: boolean = true): void {
    this.activeWorkspaceId.set(workspaceId);
    this.activeWorkspaceIsOwner.set(isOwner);
    // Optionally persist to localStorage
    localStorage.setItem('activeWorkspaceId', workspaceId.toString());
  }

  /**
   * Clear the active workspace
   */
  clearActiveWorkspace(): void {
    this.activeWorkspaceId.set(null);
    localStorage.removeItem('activeWorkspaceId');
  }

  /**
   * Load active workspace from localStorage on app init
   */
  loadActiveWorkspaceFromStorage(): void {
    const savedWorkspaceId = localStorage.getItem('activeWorkspaceId');
    if (savedWorkspaceId) {
      const workspaceId = parseInt(savedWorkspaceId, 10);
      if (!isNaN(workspaceId)) {
        this.activeWorkspaceId.set(workspaceId);
      }
    }
  }
}
