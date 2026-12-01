/**
 * Task-related constants used across the application
 * Centralized to ensure consistency and reusability
 */

export interface StatusOption {
  value: string;
  label: string;
  emoji: string;
}

export interface PriorityOption {
  value: string;
  label: string;
  emoji: string;
}

export interface TaskTypeOption {
  value: string;
  label: string;
  color: string;
  icon?: string;
}

export interface TimeOption {
  value: number;
  label: string;
}

export interface RepeatOption {
  value: string;
  label: string;
  iconType: string;
}

/**
 * Task Status Options
 * Used in task creation, editing, and filtering
 * Must match backend schema: Scheduled, In Progress, Done
 */
export const TASK_STATUS_OPTIONS: StatusOption[] = [
  { value: 'Scheduled', label: 'Scheduled', emoji: '\u{1F4C5}' },     // 📅
  { value: 'In Progress', label: 'In Progress', emoji: '\u{1F6E0}\u{FE0F}' }, // 🛠️
  { value: 'Done', label: 'Done', emoji: '\u{2705}' }                 // ✅
];

/**
 * Task Priority Options
 * Used in task creation, editing, and filtering
 */
export const TASK_PRIORITY_OPTIONS: PriorityOption[] = [
  { value: 'None', label: 'None', emoji: '\u{2796}' },               // ➖
  { value: 'Critical', label: 'Critical', emoji: '\u{1F534}' },      // 🔴
  { value: 'High', label: 'High', emoji: '\u{1F525}' },              // 🔥
  { value: 'Medium', label: 'Medium', emoji: '\u{1F7E1}' },          // 🟡
  { value: 'Low', label: 'Low', emoji: '\u{1F7E2}' },                // 🟢
  { value: 'Lowest', label: 'Lowest', emoji: '\u{1F535}' }           // 🔵
];

/**
 * Task Type Options
 * Used in task creation, editing, and categorization.
 * Only Feature and Bug, as in the production bundle (chunk-WN4PKLBZ.js); these are also the only default project
 * types Server creates (TASK_TYPE_OPTIONS in the backend). The other 9 Old types were removed on 2026-12-01.
 */
export const TASK_TYPE_OPTIONS: TaskTypeOption[] = [
  { value: 'Feature', label: 'Feature', color: '#10b981', icon: 'star' },         // Green
  { value: 'Bug', label: 'Bug', color: '#ef4444', icon: 'bug' }                   // Red
];

/**
 * Estimated Time Options
 * Preset time values for task estimation
 */
export const ESTIMATED_TIME_OPTIONS: TimeOption[] = [
  { value: 0.25, label: '15 min' },
  { value: 0.5, label: '30 min' },
  { value: 0.75, label: '45 min' },
  { value: 1, label: '1 hour' },
  { value: 1.5, label: '1:30 hours' },
  { value: 2, label: '2:00 hours' },
  { value: 3, label: '3:00 hours' },
  { value: 4, label: '4:00 hours' },
  { value: 5, label: '5:00 hours' },
  { value: 6, label: '6:00 hours' },
  { value: 7, label: '7:00 hours' },
  { value: 8, label: '8:00 hours' },
  { value: 9, label: '9:00 hours' },
  { value: 10, label: '10:00 hours' }
];

/**
 * Repeat Options for Recurring Tasks
 * Used in task creation for setting up recurring tasks
 */
export const REPEAT_OPTIONS: RepeatOption[] = [
  { value: 'after-completion', label: 'After completion', iconType: 'check' },
  { value: 'time-based', label: 'Time-based', iconType: 'clock' },
  { value: 'daily', label: 'Every day', iconType: 'calendar' },
  { value: 'workday', label: 'Every workday', iconType: 'briefcase' },
  { value: 'weekly', label: 'Every week', iconType: 'calendar' },
  { value: 'monthly', label: 'Every month', iconType: 'calendar' },
  { value: 'yearly', label: 'Every year', iconType: 'calendar' },
  { value: 'custom', label: 'Customize repeat', iconType: 'settings' }
];

/**
 * Helper function to get status option by value
 */
export function getStatusOption(value: string): StatusOption | undefined {
  return TASK_STATUS_OPTIONS.find(opt => opt.value === value);
}

/**
 * Helper function to get priority option by value
 */
export function getPriorityOption(value: string): PriorityOption | undefined {
  return TASK_PRIORITY_OPTIONS.find(opt => opt.value === value);
}

/**
 * Helper function to get task type option by value
 */
export function getTaskTypeOption(value: string): TaskTypeOption | undefined {
  return TASK_TYPE_OPTIONS.find(opt => opt.value === value);
}

/**
 * Helper function to get time option by value
 */
export function getTimeOption(value: number): TimeOption | undefined {
  return ESTIMATED_TIME_OPTIONS.find(opt => opt.value === value);
}

/**
 * Helper function to format time value to label
 */
export function formatTimeValue(hours: number | null | undefined): string {
  if (!hours && hours !== 0) return '0h';
  const option = getTimeOption(hours);
  return option ? option.label : `${hours}h`;
}
