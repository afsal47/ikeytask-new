import { Component, Input, Output, EventEmitter, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { ColorPickerModule } from 'primeng/colorpicker';
import { CheckboxModule } from 'primeng/checkbox';
import { TabViewModule } from 'primeng/tabview';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { MessageModule } from 'primeng/message';
import { TagModule } from 'primeng/tag';
import { MessageService } from 'primeng/api';
import { 
  TypesService, 
  WorkstationTaskType, 
  WorkstationEventType,
  ProjectTaskType,
  ProjectEventType
} from '../../../core/services/types.service';
import { TASK_TYPE_OPTIONS } from '../../../core/constants/task.constants';

interface EditableType {
  id?: number;
  name: string;
  colorCode: string;
  icon?: string;
  isEnabled: boolean;
  displayOrder: number;
  enabledForTasks: boolean;
  enabledForEvents: boolean;
  inheritedFromWorkstation?: boolean;
}

@Component({
  selector: 'app-edit-types-modal',
  standalone: true,
  imports: [
    CommonModule, 
    FormsModule,
    ButtonModule,
    DialogModule,
    InputTextModule,
    ColorPickerModule,
    CheckboxModule,
    TabViewModule,
    ProgressSpinnerModule,
    MessageModule,
    TagModule
  ],
  providers: [MessageService],
  templateUrl: './edit-types-modal.component.html',
  styleUrls: ['./edit-types-modal.component.scss']
})
export class EditTypesModalComponent implements OnInit {
  @Input() isOpen = false;
  @Input() mode: 'workstation' | 'project' = 'workstation';
  @Input() projectId?: number;
  @Output() close = new EventEmitter<void>();
  @Output() saved = new EventEmitter<void>();

  types = signal<EditableType[]>([]);
  isLoading = signal(false);
  isSaving = signal(false);
  error = signal<string | null>(null);
  activeTab: 'workstation' | 'project' = 'workstation';
  activeTabIndex = 0;

  // Per-type editing, as in the production bundle (chunk-K7MWICAL.js)
  activeMenuIndex: number | null = null;
  editingIndex: number | null = null;
  showCreateTypeModal = false;
  newTypeName = '';
  newTypeColor = '#3b82f6';

  constructor(
    private typesService: TypesService,
    private messageService: MessageService
  ) {}

  ngOnInit() {
    if (this.isOpen) {
      this.loadTypes();
    }
  }

  ngOnChanges() {
    if (this.isOpen) {
      this.loadTypes();
    }
  }

  loadTypes() {
    this.isLoading.set(true);
    this.error.set(null);

    if (this.projectId) {
      // Project mode, as in the production bundle: only GET types/project/:id/tasks, enabled types only,
      // sorted by displayOrder. No event types and no default types are merged in.
      this.typesService.getProjectTaskTypes(this.projectId).subscribe({
        next: (taskTypes) => {
          const types = (taskTypes || [])
            .filter(t => t.isEnabled)
            .map(t => ({
              id: t.id,
              name: t.name,
              colorCode: t.colorCode,
              icon: t.icon,
              isEnabled: t.isEnabled,
              displayOrder: t.displayOrder,
              enabledForTasks: true,
              enabledForEvents: false,
              inheritedFromWorkstation: t.inheritedFromWorkstation
            }))
            .sort((x, y) => x.displayOrder - y.displayOrder);
          this.types.set(types);
          this.isLoading.set(false);
        },
        error: (err) => {
          console.error('Error loading project task types:', err);
          this.types.set([]);
          this.error.set('Failed to load types. Please try again.');
          this.isLoading.set(false);
        }
      });
    } else {
      // Workstation mode (no projectId)
      Promise.all([
        this.typesService.getWorkstationTaskTypes().toPromise(),
        this.typesService.getWorkstationEventTypes().toPromise()
      ]).then(([taskTypes, eventTypes]) => {
        const combinedTypes = this.combineTypesWithDefaults(taskTypes || [], eventTypes || []);
        this.types.set(combinedTypes);
        this.isLoading.set(false);
      }).catch(err => {
        console.error('Error loading workstation types:', err);
        // On error, still show default types
        const defaultTypes = this.getDefaultTypes();
        this.types.set(defaultTypes);
        this.isLoading.set(false);
      });
    }
  }

  getDefaultTypes(): EditableType[] {
    // Convert default task types from constants to EditableType format
    return TASK_TYPE_OPTIONS.map((type, index) => ({
      name: type.value,
      colorCode: type.color,
      icon: type.icon,
      isEnabled: true,
      displayOrder: index,
      enabledForTasks: true,
      enabledForEvents: false,
      inheritedFromWorkstation: false
    }));
  }

  combineTypesWithDefaults(taskTypes: WorkstationTaskType[], eventTypes: WorkstationEventType[]): EditableType[] {
    const typeMap = new Map<string, EditableType>();
    
    // First add default types
    const defaultTypes = this.getDefaultTypes();
    defaultTypes.forEach(type => {
      typeMap.set(type.name, type);
    });

    // Then add/override with database task types
    taskTypes.forEach(type => {
      typeMap.set(type.name, {
        id: type.id,
        name: type.name,
        colorCode: type.colorCode,
        icon: type.icon,
        isEnabled: type.isEnabled,
        displayOrder: type.displayOrder,
        enabledForTasks: true,
        enabledForEvents: typeMap.get(type.name)?.enabledForEvents || false
      });
    });

    // Add event types (merge if same name exists)
    eventTypes.forEach(type => {
      if (typeMap.has(type.name)) {
        const existing = typeMap.get(type.name)!;
        existing.enabledForEvents = true;
      } else {
        typeMap.set(type.name, {
          id: type.id,
          name: type.name,
          colorCode: type.colorCode,
          icon: type.icon,
          isEnabled: type.isEnabled,
          displayOrder: type.displayOrder,
          enabledForTasks: false,
          enabledForEvents: true
        });
      }
    });

    return Array.from(typeMap.values()).sort((a, b) => a.displayOrder - b.displayOrder);
  }

  combineProjectTypesWithDefaults(taskTypes: ProjectTaskType[], eventTypes: ProjectEventType[]): EditableType[] {
    const typeMap = new Map<string, EditableType>();
    
    // First add default types
    const defaultTypes = this.getDefaultTypes();
    defaultTypes.forEach(type => {
      typeMap.set(type.name, {
        ...type,
        inheritedFromWorkstation: true  // Mark as inherited for project view
      });
    });

    // Then add/override with database project types
    taskTypes.forEach(type => {
      typeMap.set(type.name, {
        id: type.id,
        name: type.name,
        colorCode: type.colorCode,
        icon: type.icon,
        isEnabled: type.isEnabled,
        displayOrder: type.displayOrder,
        enabledForTasks: true,
        enabledForEvents: typeMap.get(type.name)?.enabledForEvents || false,
        inheritedFromWorkstation: type.inheritedFromWorkstation
      });
    });

    // Add event types (merge if same name exists)
    eventTypes.forEach(type => {
      if (typeMap.has(type.name)) {
        const existing = typeMap.get(type.name)!;
        existing.enabledForEvents = true;
        if (type.inheritedFromWorkstation !== undefined) {
          existing.inheritedFromWorkstation = type.inheritedFromWorkstation;
        }
      } else {
        typeMap.set(type.name, {
          id: type.id,
          name: type.name,
          colorCode: type.colorCode,
          icon: type.icon,
          isEnabled: type.isEnabled,
          displayOrder: type.displayOrder,
          enabledForTasks: false,
          enabledForEvents: true,
          inheritedFromWorkstation: type.inheritedFromWorkstation
        });
      }
    });

    return Array.from(typeMap.values()).sort((a, b) => a.displayOrder - b.displayOrder);
  }

  combineTypes(taskTypes: WorkstationTaskType[], eventTypes: WorkstationEventType[]): EditableType[] {
    const typeMap = new Map<string, EditableType>();

    // Add task types
    taskTypes.forEach(type => {
      typeMap.set(type.name, {
        id: type.id,
        name: type.name,
        colorCode: type.colorCode,
        icon: type.icon,
        isEnabled: type.isEnabled,
        displayOrder: type.displayOrder,
        enabledForTasks: true,
        enabledForEvents: false
      });
    });

    // Add or update with event types
    eventTypes.forEach(type => {
      const existing = typeMap.get(type.name);
      if (existing) {
        existing.enabledForEvents = true;
      } else {
        typeMap.set(type.name, {
          id: type.id,
          name: type.name,
          colorCode: type.colorCode,
          icon: type.icon,
          isEnabled: type.isEnabled,
          displayOrder: type.displayOrder,
          enabledForTasks: false,
          enabledForEvents: true
        });
      }
    });

    return Array.from(typeMap.values()).sort((a, b) => a.displayOrder - b.displayOrder);
  }

  combineProjectTypes(taskTypes: ProjectTaskType[], eventTypes: ProjectEventType[]): EditableType[] {
    const typeMap = new Map<string, EditableType>();

    // Add task types
    taskTypes.forEach(type => {
      typeMap.set(type.name, {
        id: type.id,
        name: type.name,
        colorCode: type.colorCode,
        icon: type.icon,
        isEnabled: type.isEnabled,
        displayOrder: type.displayOrder,
        enabledForTasks: true,
        enabledForEvents: false,
        inheritedFromWorkstation: type.inheritedFromWorkstation
      });
    });

    // Add or update with event types
    eventTypes.forEach(type => {
      const existing = typeMap.get(type.name);
      if (existing) {
        existing.enabledForEvents = true;
      } else {
        typeMap.set(type.name, {
          id: type.id,
          name: type.name,
          colorCode: type.colorCode,
          icon: type.icon,
          isEnabled: type.isEnabled,
          displayOrder: type.displayOrder,
          enabledForTasks: false,
          enabledForEvents: true,
          inheritedFromWorkstation: type.inheritedFromWorkstation
        });
      }
    });

    return Array.from(typeMap.values()).sort((a, b) => a.displayOrder - b.displayOrder);
  }

  onClose() {
    // Bundle: in project mode the parent always reloads its types on close
    if (this.projectId) {
      this.saved.emit();
    }
    this.close.emit();
  }

  onSave() {
    // Bundle: nothing is sent here any more. Every create, edit and remove is saved at once by its own call
    // (createType / onRemoveType); the project batch route (POST types/project/:id/batch) no longer exists on Server.
    this.isSaving.set(true);
    this.error.set(null);
    if (this.projectId) {
      this.isSaving.set(false);
      this.saved.emit();
      this.onClose();
    } else {
      this.isSaving.set(false);
      this.onClose();
    }
  }

  toggleTaskEnabled(type: EditableType) {
    type.enabledForTasks = !type.enabledForTasks;
  }

  toggleEventEnabled(type: EditableType) {
    type.enabledForEvents = !type.enabledForEvents;
  }

  setActiveTab(tab: 'workstation' | 'project') {
    this.activeTab = tab;
    this.activeTabIndex = tab === 'workstation' ? 0 : 1;
    this.loadTypes();
  }

  openCreateTypeModal(): void {
    this.newTypeName = '';
    this.newTypeColor = this.getRandomColor();
    this.editingIndex = null;
    this.showCreateTypeModal = true;
  }

  closeCreateTypeModal(): void {
    this.showCreateTypeModal = false;
  }

  /**
   * Create or edit one type. Matches the production bundle (chunk-K7MWICAL.js):
   * - project, editing a saved type: PUT types/project/tasks/:id
   * - project, new type: POST types/project/tasks
   * Both reload the list on success. Without a projectId the change stays local.
   */
  createType(): void {
    const name = this.newTypeName?.trim();
    if (!name) {
      return;
    }
    const currentTypes = this.types();

    if (this.projectId) {
      const colorCode = this.newTypeColor || this.getRandomColor();
      if (this.editingIndex !== null) {
        const existing = currentTypes[this.editingIndex];
        if (existing && existing.id) {
          this.isSaving.set(true);
          this.typesService.updateProjectTaskType(existing.id, {
            name,
            colorCode,
            icon: existing.icon,
            isEnabled: existing.isEnabled,
            inheritedFromWorkstation: existing.inheritedFromWorkstation ?? false,
            displayOrder: existing.displayOrder
          }).subscribe({
            next: () => {
              this.isSaving.set(false);
              this.showCreateTypeModal = false;
              this.editingIndex = null;
              this.loadTypes();
            },
            error: (err) => {
              console.error('Error updating project task type:', err);
              this.error.set('Failed to update task type. Please try again.');
              this.isSaving.set(false);
            }
          });
          return;
        }
      }
      this.isSaving.set(true);
      this.typesService.createProjectTaskType({
        projectId: this.projectId,
        name,
        colorCode,
        icon: '',
        isEnabled: true,
        inheritedFromWorkstation: false,
        displayOrder: currentTypes.length
      }).subscribe({
        next: () => {
          this.isSaving.set(false);
          this.showCreateTypeModal = false;
          this.editingIndex = null;
          this.loadTypes();
        },
        error: (err) => {
          console.error('Error creating project task type:', err);
          this.error.set('Failed to create task type. Please try again.');
          this.isSaving.set(false);
        }
      });
    } else {
      if (this.editingIndex !== null) {
        const updated = [...currentTypes];
        updated[this.editingIndex] = {
          ...updated[this.editingIndex],
          name,
          colorCode: this.newTypeColor || this.getRandomColor()
        };
        this.types.set(updated);
      } else {
        const newType: EditableType = {
          name,
          colorCode: this.newTypeColor || this.getRandomColor(),
          icon: '',
          isEnabled: true,
          displayOrder: currentTypes.length,
          enabledForTasks: true,
          enabledForEvents: false,
          inheritedFromWorkstation: false
        };
        this.types.set([...currentTypes, newType]);
      }
      this.editingIndex = null;
      this.showCreateTypeModal = false;
    }
  }

  toggleMenu(index: number, event: Event): void {
    event.stopPropagation();
    this.activeMenuIndex = this.activeMenuIndex === index ? null : index;
  }

  onEditType(index: number): void {
    const type = this.types()[index];
    if (!type) {
      return;
    }
    this.editingIndex = index;
    this.newTypeName = type.name;
    this.newTypeColor = type.colorCode || this.getRandomColor();
    this.showCreateTypeModal = true;
    this.activeMenuIndex = null;
  }

  /**
   * Remove one type: DELETE types/project/tasks/:id, then reload. No confirmation, as in the bundle.
   */
  onRemoveType(index: number): void {
    const type = this.types()[index];
    if (this.projectId && type && type.id) {
      this.isSaving.set(true);
      this.typesService.deleteProjectTaskType(type.id).subscribe({
        next: () => {
          this.isSaving.set(false);
          this.activeMenuIndex = null;
          this.loadTypes();
        },
        error: (err) => {
          console.error('Error deleting project task type:', err);
          this.error.set('Failed to remove task type. Please try again.');
          this.isSaving.set(false);
          this.activeMenuIndex = null;
        }
      });
    } else {
      this.removeType(index);
      this.activeMenuIndex = null;
    }
  }

  addNewType() {
    const currentTypes = this.types();
    const newType: EditableType = {
      name: '',
      colorCode: this.getRandomColor(),
      icon: '',
      isEnabled: true,
      displayOrder: currentTypes.length,
      enabledForTasks: true,
      enabledForEvents: false,
      inheritedFromWorkstation: false
    };
    this.types.set([...currentTypes, newType]);
  }

  removeType(index: number) {
    const currentTypes = this.types();
    this.types.set(currentTypes.filter((_, i) => i !== index));
  }

  isNewType(type: EditableType): boolean {
    // Check if this is a newly added type (not from database or defaults)
    return !type.id && type.name === '';
  }

  getRandomColor(): string {
    const colors = [
      '#3b82f6', // blue
      '#ef4444', // red
      '#10b981', // green
      '#f59e0b', // amber
      '#8b5cf6', // purple
      '#ec4899', // pink
      '#14b8a6', // teal
      '#f97316', // orange
      '#6366f1', // indigo
      '#84cc16', // lime
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }
}
