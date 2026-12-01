import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

// PrimeNG Form Components
import { InputTextModule } from 'primeng/inputtext';
import { InputTextareaModule } from 'primeng/inputtextarea';
import { InputNumberModule } from 'primeng/inputnumber';
import { PasswordModule } from 'primeng/password';
import { DropdownModule } from 'primeng/dropdown';
import { CalendarModule } from 'primeng/calendar';
import { CheckboxModule } from 'primeng/checkbox';
import { RadioButtonModule } from 'primeng/radiobutton';

// PrimeNG Button & Action Components
import { ButtonModule } from 'primeng/button';
import { SplitButtonModule } from 'primeng/splitbutton';
import { ToggleButtonModule } from 'primeng/togglebutton';

// PrimeNG Data Display
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { BadgeModule } from 'primeng/badge';
import { ChipModule } from 'primeng/chip';

// PrimeNG Overlay
import { DialogModule } from 'primeng/dialog';
import { OverlayPanelModule } from 'primeng/overlaypanel';
import { TooltipModule } from 'primeng/tooltip';
import { ToastModule } from 'primeng/toast';
import { MessageModule } from 'primeng/message';
import { MessagesModule } from 'primeng/messages';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmPopupModule } from 'primeng/confirmpopup';

// PrimeNG Menu & Navigation
import { MenuModule } from 'primeng/menu';
import { TieredMenuModule } from 'primeng/tieredmenu';
import { TabViewModule } from 'primeng/tabview';
import { BreadcrumbModule } from 'primeng/breadcrumb';

// PrimeNG File Upload
import { FileUploadModule } from 'primeng/fileupload';

// PrimeNG Progress & Loading
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { ProgressBarModule } from 'primeng/progressbar';
import { SkeletonModule } from 'primeng/skeleton';

// PrimeNG Other
import { ColorPickerModule } from 'primeng/colorpicker';
import { InputGroupModule } from 'primeng/inputgroup';
import { InputGroupAddonModule } from 'primeng/inputgroupaddon';
import { EditorModule } from 'primeng/editor';

const PRIMENG_MODULES = [
  // Forms
  InputTextModule,
  InputTextareaModule,
  InputNumberModule,
  PasswordModule,
  DropdownModule,
  CalendarModule,
  CheckboxModule,
  RadioButtonModule,
  EditorModule,
  
  // Buttons
  ButtonModule,
  SplitButtonModule,
  ToggleButtonModule,
  
  // Data Display
  TableModule,
  TagModule,
  BadgeModule,
  ChipModule,
  
  // Overlay
  DialogModule,
  OverlayPanelModule,
  TooltipModule,
  ToastModule,
  MessageModule,
  MessagesModule,
  ConfirmDialogModule,
  ConfirmPopupModule,
  
  // Menu & Navigation
  MenuModule,
  TieredMenuModule,
  TabViewModule,
  BreadcrumbModule,
  
  // File Upload
  FileUploadModule,
  
  // Progress & Loading
  ProgressSpinnerModule,
  ProgressBarModule,
  SkeletonModule,
  
  // Other
  ColorPickerModule,
  InputGroupModule,
  InputGroupAddonModule
];

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    ...PRIMENG_MODULES
  ],
  exports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    ...PRIMENG_MODULES
  ]
})
export class PrimeNGModule { }




