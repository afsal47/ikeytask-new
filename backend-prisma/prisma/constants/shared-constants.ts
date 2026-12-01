/**
 * Shared Constants for Task Management System
 * These constants are used for both seeding the database and frontend display
 * Ensures consistency between database defaults and UI options
 */

// Task Status Options - Workflow states for tasks
export const TASK_STATUS_OPTIONS = [
  { value: 'New Task', label: 'New Task', emoji: '🆕', order: 0 },
  { value: 'Backlog', label: 'Backlog', emoji: '📋', order: 1 },
  { value: 'To Do', label: 'To Do', emoji: '📅', order: 2 },
  { value: 'In Progress', label: 'In Progress', emoji: '🛠️', order: 3 },
  { value: 'In Review', label: 'In Review', emoji: '🔍', order: 4 },
  { value: 'Testing', label: 'Testing', emoji: '🧪', order: 5 },
  { value: 'Done', label: 'Done', emoji: '✅', order: 6 },
  { value: 'Blocked', label: 'Blocked', emoji: '🚫', order: 7 }
];

// Task Priority Options - Urgency levels
export const TASK_PRIORITY_OPTIONS = [
  { value: 'None', label: 'None', emoji: '➖', color: '#9ca3af', order: 0 },
  { value: 'Lowest', label: 'Lowest', emoji: '🔵', color: '#3b82f6', order: 1 },
  { value: 'Low', label: 'Low', emoji: '🟢', color: '#10b981', order: 2 },
  { value: 'Medium', label: 'Medium', emoji: '🟡', color: '#f59e0b', order: 3 },
  { value: 'High', label: 'High', emoji: '🔥', color: '#ef4444', order: 4 },
  { value: 'Critical', label: 'Critical', emoji: '🔴', color: '#dc2626', order: 5 }
];

// Task Type Options - Categories of work
export const TASK_TYPE_OPTIONS = [
  // Development Types
  { value: 'Feature', label: 'Feature', color: '#10b981', icon: 'star', category: 'Development', order: 0 },
  { value: 'Bug', label: 'Bug', color: '#ef4444', icon: 'bug', category: 'Development', order: 1 },
  { value: 'Improvement', label: 'Improvement', color: '#f59e0b', icon: 'trending-up', category: 'Development', order: 2 },
  { value: 'Refactor', label: 'Refactor', color: '#8b5cf6', icon: 'refresh', category: 'Development', order: 3 },
  
  // Business Types
  { value: 'Operational', label: 'Operational', color: '#3b82f6', icon: 'settings', category: 'Business', order: 4 },
  { value: 'Technical', label: 'Technical', color: '#06b6d4', icon: 'code', category: 'Business', order: 5 },
  { value: 'Strategic', label: 'Strategic', color: '#ec4899', icon: 'target', category: 'Business', order: 6 },
  { value: 'Hiring', label: 'Hiring', color: '#14b8a6', icon: 'users', category: 'Business', order: 7 },
  { value: 'Financial', label: 'Financial', color: '#84cc16', icon: 'dollar-sign', category: 'Business', order: 8 },
  { value: 'Meeting', label: 'Meeting', color: '#f97316', icon: 'calendar', category: 'Business', order: 9 },
  { value: 'Review', label: 'Review', color: '#6366f1', icon: 'eye', category: 'Business', order: 10 }
];

// Event Type Options - Calendar event categories
export const EVENT_TYPE_OPTIONS = [
  { value: 'Meeting', label: 'Meeting', color: '#f97316', icon: 'calendar', order: 0 },
  { value: 'Online Call', label: 'Online Call', color: '#06b6d4', icon: 'phone', order: 1 },
  { value: 'Interview', label: 'Interview', color: '#14b8a6', icon: 'users', order: 2 },
  { value: 'Training', label: 'Training', color: '#8b5cf6', icon: 'book', order: 3 },
  { value: 'Workshop', label: 'Workshop', color: '#ec4899', icon: 'tools', order: 4 },
  { value: 'Conference', label: 'Conference', color: '#6366f1', icon: 'globe', order: 5 }
];

// User Roles - System access levels
export const USER_ROLES = [
  { value: 'Admin', label: 'Administrator', description: 'Full system access', order: 0 },
  { value: 'Manager', label: 'Manager', description: 'Project and team management', order: 1 },
  { value: 'Team Lead', label: 'Team Lead', description: 'Team and task management', order: 2 },
  { value: 'Developer', label: 'Developer', description: 'Task execution and updates', order: 3 },
  { value: 'Viewer', label: 'Viewer', description: 'Read-only access', order: 4 }
];

// Project Status Options
export const PROJECT_STATUS_OPTIONS = [
  { value: 'Planning', label: 'Planning', color: '#6b7280', order: 0 },
  { value: 'Active', label: 'Active', color: '#10b981', order: 1 },
  { value: 'On Hold', label: 'On Hold', color: '#f59e0b', order: 2 },
  { value: 'Completed', label: 'Completed', color: '#3b82f6', order: 3 },
  { value: 'Archived', label: 'Archived', color: '#9ca3af', order: 4 }
];

// Sprint Status Options
export const SPRINT_STATUS_OPTIONS = [
  { value: 'Planning', label: 'Planning', color: '#6b7280', order: 0 },
  { value: 'Active', label: 'Active', color: '#10b981', order: 1 },
  { value: 'Review', label: 'Review', color: '#f59e0b', order: 2 },
  { value: 'Completed', label: 'Completed', color: '#3b82f6', order: 3 }
];

// Default Tenant Configuration
export const DEFAULT_TENANT = {
  code: 'DEFAULT',
  name: 'Default Organization',
  email: 'admin@example.com',
  subscriptionTier: 'Pro',
  maxUsers: 50,
  maxProjects: 20
};

// Default Admin User
export const DEFAULT_ADMIN = {
  userName: 'admin',
  email: 'admin@example.com',
  password: 'Admin@123', // Should be changed on first login
  role: 'Admin'
};

// Development/Demo Configuration
export const DEMO_CONFIG = {
  createDemoProjects: true,
  numberOfProjects: 3,
  tasksPerProject: 10,
  usersPerProject: 5
};