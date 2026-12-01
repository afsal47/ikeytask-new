import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-project-tools-sidebar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './project-tools-sidebar.component.html',
  styleUrl: './project-tools-sidebar.component.scss'
})
export class ProjectToolsSidebarComponent {
  // Accept project data and active tab from parent component
  projectId = input<number | null>(null);
  projectName = input<string>('');
  activeTab = input<string>('tasks');

  // Per-project view permissions from the parent (GET projects/:id/permissions). Same inputs and defaults (true) as the
  // production bundle (chunk-K7MWICAL.js). A tab without permission is greyed out (class "disabled") and ignores clicks.
  canViewTasks = input<boolean>(true);
  canViewTodos = input<boolean>(true);
  canViewMembers = input<boolean>(true);
  canViewRoles = input<boolean>(true);
  canViewAnalysis = input<boolean>(true);
  canViewSettings = input<boolean>(true);

  // Emit event when tab is clicked
  tabChange = output<string>();

  onTabClick(tab: string): void {
    this.tabChange.emit(tab);
  }

  isToolActive(tool: string): boolean {
    return this.activeTab() === tool;
  }
}
