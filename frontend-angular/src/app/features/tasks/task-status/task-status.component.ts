import { Component, Input, Output, EventEmitter, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NzMessageModule, NzMessageService } from 'ng-zorro-antd/message';
import { Task, TaskStatus, UpdateTaskStatusDto, TaskService, CreateTimeLogDto, TimeLog } from '../../../core/services/task.service';

@Component({
  selector: 'app-task-status',
  standalone: true,
  imports: [CommonModule, FormsModule, NzMessageModule],
  providers: [NzMessageService],
  template: `
    <div class="task-status-container">
      <!-- Current Status Card -->
      <div class="status-card status-compact">
        <div class="status-compact-content">
          <div class="status-info">
            <span class="status-label">Current Status</span>
            <span 
              class="status-badge-compact"
              [style.backgroundColor]="taskService.getStatusColor(task.status)">
              {{ task.status }}
            </span>
          </div>
          <div class="progress-compact">
            <div class="progress-ring" [style.background]="getProgressGradient()">
              <span class="progress-value">{{ task.progressPercent || 0 }}%</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Progress Bar Card -->
      <div class="status-card">
        <div class="card-header">
          <svg class="header-icon" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
            <path d="M22 4L12 14.01l-3-3"/>
          </svg>
          <h4 class="card-title">Adjust Progress</h4>
        </div>
        <div class="progress-controls">
          <input
            type="range"
            min="0"
            max="100"
            [(ngModel)]="progressPercent"
            (input)="onProgressChange()"
            class="progress-slider"
            [disabled]="task.status === 'Done'"
          />
          <div class="progress-markers">
            <span>0%</span>
            <span>25%</span>
            <span>50%</span>
            <span>75%</span>
            <span>100%</span>
          </div>
        </div>
        <div class="progress-actions" *ngIf="progressChanged && !selectedStatus">
          <button (click)="updateProgressOnly()" class="btn-progress">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
              <polyline points="17 21 17 13 7 13 7 21"/>
              <polyline points="7 3 7 8 15 8"/>
            </svg>
            Save Progress
          </button>
          <button (click)="resetProgress()" class="btn-reset">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/>
              <path d="M21 3v5h-5"/>
            </svg>
            Reset
          </button>
        </div>
      </div>

      <!-- Status Transitions Card -->
      <div class="status-card">
        <div class="card-header">
          <svg class="header-icon" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="16 18 22 12 16 6"/>
            <polyline points="8 6 2 12 8 18"/>
          </svg>
          <h4 class="card-title">Change Status</h4>
        </div>
        <div class="status-grid">
          <button
            *ngFor="let status of availableTransitions"
            (click)="selectStatus(status)"
            class="status-option"
            [class.status-selected]="selectedStatus === status"
            [style.borderColor]="taskService.getStatusColor(status)">
            <div class="status-indicator" [style.backgroundColor]="taskService.getStatusColor(status)"></div>
            <span [style.color]="selectedStatus === status ? taskService.getStatusColor(status) : '#64748b'">{{ status }}</span>
            <svg *ngIf="selectedStatus === status" class="check-icon" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
              <path d="M20 6L9 17l-5-5"/>
            </svg>
          </button>
        </div>
      </div>

      <!-- Hours Tracking Section -->
      <div class="status-card">
        <div class="card-header">
          <svg class="header-icon" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <polyline points="12 6 12 12 16 14"/>
          </svg>
          <h4 class="card-title">Hours Tracking</h4>
        </div>

        <!-- Time Tracker -->
        <div class="time-tracker">
          <div class="timer-display" [class.timer-active]="isTimerRunning" [class.timer-paused]="isTimerPaused">
            <div class="timer-icon" [class.timer-icon-active]="isTimerRunning" [class.timer-icon-paused]="isTimerPaused">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/>
                <polyline points="12 6 12 12 16 14"/>
              </svg>
            </div>
            <div class="timer-info">
              <span class="timer-label">{{ getTimerLabel() }}</span>
              <span class="timer-value">{{ formatTimerDisplay() }}</span>
              <span class="timer-session" *ngIf="isTimerRunning || isTimerPaused">Session started at {{ formatTime(timerStartTime!) }}</span>
              <span class="timer-total">Total Time on Task: <strong>{{ formatTotalHours(task.actualHours || 0) }}</strong></span>
            </div>
          </div>
          <div class="timer-controls">
            <!-- Start Button (shown when not running) -->
            <button 
              *ngIf="!isTimerRunning && !isTimerPaused"
              (click)="startTimer()"
              class="btn-start-work">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polygon points="5 3 19 12 5 21 5 3"/>
              </svg>
              Start Work
            </button>

            <!-- Pause Button (shown when running) -->
            <button 
              *ngIf="isTimerRunning && !isTimerPaused"
              (click)="pauseTimer()"
              class="btn-pause-work">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="6" y="4" width="4" height="16"/>
                <rect x="14" y="4" width="4" height="16"/>
              </svg>
              Pause
            </button>

            <!-- Resume Button (shown when paused) -->
            <button 
              *ngIf="isTimerPaused"
              (click)="resumeTimer()"
              class="btn-resume-work">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polygon points="5 3 19 12 5 21 5 3"/>
              </svg>
              Resume
            </button>

            <!-- Stop Button (always shown when timer has been started) -->
            <button 
              *ngIf="isTimerRunning || isTimerPaused"
              (click)="stopTimer()"
              class="btn-stop-work">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
              </svg>
              Stop & Save
            </button>
          </div>
        </div>

        <div class="hours-tracking">
          <div class="hours-summary">
            <div class="hours-item-display">
              <span class="hours-label-display">Estimated</span>
              <span class="hours-value-display">{{ task.estimatedHours || 0 }}h</span>
            </div>
            <div class="hours-divider-display"></div>
            <div class="hours-item-display">
              <span class="hours-label-display">Actual</span>
              <span class="hours-value-display">{{ task.actualHours || 0 }}h</span>
            </div>
            <div class="hours-divider-display"></div>
            <div class="hours-item-display">
              <span class="hours-label-display">Remaining</span>
              <span class="hours-value-display">{{ getRemainingHours() }}h</span>
            </div>
          </div>
          <div class="hours-input-group">
            <label for="actualHours" class="hours-input-label">Update Actual Hours</label>
            <div class="hours-input-row">
              <input
                type="number"
                id="actualHours"
                [(ngModel)]="actualHours"
                class="hours-input"
                placeholder="Enter actual hours worked"
                min="0"
                step="0.5"
              />
              <button 
                (click)="updateActualHours()"
                [disabled]="actualHours === (task.actualHours || 0)"
                class="btn-update-hours">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
                  <polyline points="17 21 17 13 7 13 7 21"/>
                  <polyline points="7 3 7 8 15 8"/>
                </svg>
                Save Hours
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Comment Section -->
      <div class="status-card" *ngIf="selectedStatus">
        <div class="card-header">
          <svg class="header-icon" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
          <h4 class="card-title">Add Comment <span class="optional-badge">Optional</span></h4>
        </div>
        <textarea
          [(ngModel)]="statusComment"
          rows="2"
          class="comment-textarea"
          placeholder="Explain the reason for this status change...">
        </textarea>
      </div>

      <!-- Action Buttons -->
      <div class="action-bar" *ngIf="selectedStatus">
        <button (click)="updateStatus()" class="btn-primary">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M20 6L9 17l-5-5"/>
          </svg>
          Update Status
        </button>
        <button (click)="cancel()" class="btn-secondary">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
          Cancel
        </button>
      </div>

      <!-- Status History -->
      <div class="status-card history-card" *ngIf="showHistory">
        <div class="card-header">
          <svg class="header-icon" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
            <path d="M3 3v5h5"/>
            <path d="M12 7v5l4 2"/>
          </svg>
          <h4 class="card-title">Status History</h4>
        </div>
        <div class="history-list">
          <div *ngFor="let history of statusHistory; let i = index" class="history-item">
            <div class="history-timeline"></div>
            <div class="history-content">
              <div class="history-change">
                <span class="history-from">{{ history.oldValue }}</span>
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M5 12h14M12 5l7 7-7 7"/>
                </svg>
                <span class="history-to">{{ history.newValue }}</span>
              </div>
              <div class="history-meta">
                <span class="history-user" *ngIf="history.user">{{ history.user.userName }}</span>
                <span class="history-date">{{ formatDate(history.changedDate) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .task-status-container {
      padding: 0.75rem;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    /* Status Card Styling */
    .status-card {
      background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 0.75rem;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
      transition: all 0.2s ease;
    }

    .status-card:hover {
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
      border-color: #cbd5e1;
    }

    /* Card Header */
    .card-header {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-bottom: 0.75rem;
      padding-bottom: 0.5rem;
      border-bottom: 1px solid #f1f5f9;
    }

    .header-icon {
      color: #667eea;
      flex-shrink: 0;
    }

    .card-title {
      font-size: 0.75rem;
      font-weight: 700;
      color: #334155;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin: 0;
    }

    .optional-badge {
      display: inline-block;
      font-size: 0.625rem;
      font-weight: 600;
      color: #94a3b8;
      background: #f1f5f9;
      padding: 0.125rem 0.375rem;
      border-radius: 4px;
      margin-left: 0.25rem;
      text-transform: none;
      letter-spacing: normal;
    }

    /* Compact Status Card */
    .status-compact {
      padding: 0.5rem 0.75rem;
    }

    .status-compact-content {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
    }

    .status-info {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      flex: 1;
    }

    .status-label {
      font-size: 0.65rem;
      font-weight: 600;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .status-badge-compact {
      display: inline-flex;
      align-items: center;
      padding: 0.25rem 0.5rem;
      border-radius: 4px;
      font-size: 0.7rem;
      font-weight: 700;
      color: white;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
      width: fit-content;
    }

    /* Compact Progress Ring */
    .progress-compact {
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .progress-ring {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.08);
      position: relative;
      flex-shrink: 0;
    }

    .progress-ring::before {
      content: '';
      position: absolute;
      inset: 2px;
      background: white;
      border-radius: 50%;
    }

    .progress-value {
      font-size: 0.65rem;
      font-weight: 800;
      color: #334155;
      position: relative;
      z-index: 1;
    }

    /* Progress Controls */
    .progress-controls {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .progress-slider {
      -webkit-appearance: none;
      appearance: none;
      width: 100%;
      height: 6px;
      background: linear-gradient(90deg, #e2e8f0 0%, #f1f5f9 100%);
      border-radius: 3px;
      outline: none;
      cursor: pointer;
    }

    .progress-slider::-webkit-slider-thumb {
      -webkit-appearance: none;
      appearance: none;
      width: 16px;
      height: 16px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      cursor: pointer;
      border-radius: 50%;
      box-shadow: 0 2px 4px rgba(102, 126, 234, 0.4);
      border: 2px solid white;
    }

    .progress-slider::-moz-range-thumb {
      width: 16px;
      height: 16px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      cursor: pointer;
      border-radius: 50%;
      box-shadow: 0 2px 4px rgba(102, 126, 234, 0.4);
      border: 2px solid white;
    }

    .progress-slider:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .progress-markers {
      display: flex;
      justify-content: space-between;
      font-size: 0.625rem;
      color: #94a3b8;
      font-weight: 600;
      padding: 0 0.25rem;
    }

    .progress-actions {
      display: flex;
      gap: 0.5rem;
      margin-top: 0.75rem;
      padding-top: 0.75rem;
      border-top: 1px solid #f1f5f9;
    }

    .btn-progress, .btn-reset {
      display: flex;
      align-items: center;
      gap: 0.375rem;
      padding: 0.375rem 0.625rem;
      font-size: 0.7rem;
      font-weight: 600;
      border-radius: 6px;
      border: none;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .btn-progress {
      flex: 1;
      background: linear-gradient(135deg, #10b981 0%, #059669 100%);
      color: white;
      box-shadow: 0 2px 4px rgba(16, 185, 129, 0.3);
    }

    .btn-progress:hover {
      box-shadow: 0 4px 8px rgba(16, 185, 129, 0.4);
      transform: translateY(-1px);
    }

    .btn-reset {
      background: white;
      color: #64748b;
      border: 1px solid #e2e8f0;
    }

    .btn-reset:hover {
      background: #f8fafc;
      border-color: #cbd5e1;
    }

    /* Time Tracker */
    .time-tracker {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      padding: 0.75rem;
      background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
      border-radius: 8px;
      border: 1px solid #bae6fd;
      margin-bottom: 0.75rem;
    }

    .timer-display {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.75rem;
      background: white;
      border-radius: 6px;
      border: 2px solid #e0f2fe;
      transition: all 0.3s ease;
    }

    .timer-display.timer-active {
      border-color: #10b981;
      background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%);
      animation: pulse 2s ease-in-out infinite;
    }

    @keyframes pulse {
      0%, 100% {
        box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.4);
      }
      50% {
        box-shadow: 0 0 0 10px rgba(16, 185, 129, 0);
      }
    }

    .timer-icon {
      width: 48px;
      height: 48px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #60a5fa 0%, #3b82f6 100%);
      border-radius: 50%;
      color: white;
      flex-shrink: 0;
    }

    .timer-icon-active {
      background: linear-gradient(135deg, #10b981 0%, #059669 100%);
      animation: rotate 3s linear infinite;
    }

    .timer-icon-paused {
      background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
      animation: none;
    }

    @keyframes rotate {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }

    .timer-info {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .timer-label {
      font-size: 0.65rem;
      font-weight: 600;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .timer-value {
      font-size: 1.5rem;
      font-weight: 800;
      color: #0f172a;
      font-family: 'Courier New', monospace;
      letter-spacing: 0.05em;
    }

    .timer-display.timer-active .timer-value {
      color: #10b981;
    }

    .timer-display.timer-paused .timer-value {
      color: #f59e0b;
    }

    .timer-session {
      font-size: 0.65rem;
      color: #64748b;
      font-weight: 500;
    }

    .timer-total {
      font-size: 0.75rem;
      color: #475569;
      font-weight: 600;
      padding: 0.375rem 0.625rem;
      background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
      border-radius: 4px;
      border: 1px solid #cbd5e1;
      margin-top: 0.5rem;
      display: inline-block;
    }

    .timer-total strong {
      color: #0f172a;
      font-size: 0.875rem;
      font-weight: 800;
    }

    .timer-controls {
      display: flex;
      gap: 0.5rem;
    }

    .btn-start-work,
    .btn-pause-work,
    .btn-resume-work,
    .btn-stop-work {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      padding: 0.625rem 1rem;
      font-size: 0.75rem;
      font-weight: 700;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.2s ease;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .btn-start-work {
      background: linear-gradient(135deg, #10b981 0%, #059669 100%);
      color: white;
      box-shadow: 0 4px 6px rgba(16, 185, 129, 0.3);
    }

    .btn-start-work:hover {
      box-shadow: 0 6px 12px rgba(16, 185, 129, 0.4);
      transform: translateY(-2px);
    }

    .btn-pause-work {
      background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
      color: white;
      box-shadow: 0 4px 6px rgba(245, 158, 11, 0.3);
    }

    .btn-pause-work:hover {
      box-shadow: 0 6px 12px rgba(245, 158, 11, 0.4);
      transform: translateY(-2px);
    }

    .btn-resume-work {
      background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
      color: white;
      box-shadow: 0 4px 6px rgba(59, 130, 246, 0.3);
    }

    .btn-resume-work:hover {
      box-shadow: 0 6px 12px rgba(59, 130, 246, 0.4);
      transform: translateY(-2px);
    }

    .btn-stop-work {
      background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
      color: white;
      box-shadow: 0 4px 6px rgba(239, 68, 68, 0.3);
    }

    .btn-stop-work:hover {
      box-shadow: 0 6px 12px rgba(239, 68, 68, 0.4);
      transform: translateY(-2px);
    }

    /* Hours Tracking */
    .hours-tracking {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .hours-summary {
      display: flex;
      align-items: center;
      justify-content: space-around;
      padding: 0.75rem;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border-radius: 6px;
      color: white;
    }

    .hours-item-display {
      text-align: center;
      flex: 1;
    }

    .hours-label-display {
      display: block;
      font-size: 0.65rem;
      opacity: 0.9;
      margin-bottom: 0.25rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      font-weight: 600;
    }

    .hours-value-display {
      font-size: 1rem;
      font-weight: 800;
    }

    .hours-divider-display {
      width: 1px;
      height: 30px;
      background: rgba(255, 255, 255, 0.3);
    }

    .hours-input-group {
      display: flex;
      flex-direction: column;
      gap: 0.375rem;
    }

    .hours-input-label {
      font-size: 0.7rem;
      font-weight: 600;
      color: #475569;
    }

    .hours-input-row {
      display: flex;
      gap: 0.5rem;
      align-items: center;
    }

    .hours-input {
      flex: 1;
      padding: 0.5rem;
      font-size: 0.75rem;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      background: white;
      color: #334155;
      transition: all 0.2s ease;
    }

    .hours-input:focus {
      outline: none;
      border-color: #667eea;
      box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
    }

    .btn-update-hours {
      display: flex;
      align-items: center;
      gap: 0.375rem;
      padding: 0.5rem 0.75rem;
      font-size: 0.7rem;
      font-weight: 600;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.2s ease;
      box-shadow: 0 2px 4px rgba(102, 126, 234, 0.3);
      white-space: nowrap;
    }

    .btn-update-hours:hover:not(:disabled) {
      box-shadow: 0 4px 8px rgba(102, 126, 234, 0.4);
      transform: translateY(-1px);
    }

    .btn-update-hours:disabled {
      opacity: 0.5;
      cursor: not-allowed;
      transform: none;
    }

    .btn-update-hours svg {
      flex-shrink: 0;
    }

    /* Status Grid */
    .status-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
      gap: 0.5rem;
    }

    .status-option {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.5rem 0.625rem;
      background: white;
      border: 1.5px solid #e2e8f0;
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.2s ease;
      position: relative;
      overflow: hidden;
    }

    .status-option:hover {
      background: #f8fafc;
      transform: translateY(-1px);
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
    }

    .status-option.status-selected {
      background: #f8fafc;
      border-width: 2px;
      box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.1);
    }

    .status-indicator {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      flex-shrink: 0;
      box-shadow: 0 0 4px rgba(0, 0, 0, 0.2);
    }

    .status-option span {
      flex: 1;
      font-size: 0.75rem;
      font-weight: 600;
      text-align: left;
    }

    .check-icon {
      color: #10b981;
      flex-shrink: 0;
    }

    /* Comment Textarea */
    .comment-textarea {
      width: 100%;
      padding: 0.5rem;
      font-size: 0.75rem;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      background: white;
      color: #334155;
      resize: vertical;
      transition: all 0.2s ease;
      font-family: inherit;
    }

    .comment-textarea:focus {
      outline: none;
      border-color: #667eea;
      box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
    }

    .comment-textarea::placeholder {
      color: #94a3b8;
    }

    /* Action Bar */
    .action-bar {
      display: flex;
      gap: 0.5rem;
      padding-top: 0.25rem;
    }

    .btn-primary, .btn-secondary {
      display: flex;
      align-items: center;
      gap: 0.375rem;
      padding: 0.5rem 0.875rem;
      font-size: 0.75rem;
      font-weight: 600;
      border-radius: 6px;
      border: none;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .btn-primary {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      box-shadow: 0 2px 4px rgba(102, 126, 234, 0.3);
    }

    .btn-primary:hover {
      box-shadow: 0 4px 8px rgba(102, 126, 234, 0.4);
      transform: translateY(-1px);
    }

    .btn-primary:active {
      transform: translateY(0);
    }

    .btn-secondary {
      background: white;
      color: #64748b;
      border: 1px solid #e2e8f0;
    }

    .btn-secondary:hover {
      background: #f8fafc;
      border-color: #cbd5e1;
    }

    /* History Card */
    .history-card {
      background: linear-gradient(135deg, #fefefe 0%, #f9fafb 100%);
    }

    .history-list {
      display: flex;
      flex-direction: column;
      gap: 0.625rem;
      max-height: 200px;
      overflow-y: auto;
      padding-right: 0.25rem;
    }

    .history-list::-webkit-scrollbar {
      width: 4px;
    }

    .history-list::-webkit-scrollbar-track {
      background: #f1f5f9;
      border-radius: 2px;
    }

    .history-list::-webkit-scrollbar-thumb {
      background: #cbd5e1;
      border-radius: 2px;
    }

    .history-item {
      display: flex;
      gap: 0.75rem;
      position: relative;
    }

    .history-timeline {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border: 2px solid white;
      box-shadow: 0 0 0 1px #e2e8f0, 0 2px 4px rgba(0, 0, 0, 0.1);
      flex-shrink: 0;
      margin-top: 0.125rem;
      position: relative;
    }

    .history-item:not(:last-child) .history-timeline::after {
      content: '';
      position: absolute;
      top: 12px;
      left: 50%;
      transform: translateX(-50%);
      width: 2px;
      height: 28px;
      background: linear-gradient(180deg, #cbd5e1 0%, transparent 100%);
    }

    .history-content {
      flex: 1;
      padding: 0.25rem 0;
    }

    .history-change {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-bottom: 0.25rem;
    }

    .history-change svg {
      color: #94a3b8;
      flex-shrink: 0;
    }

    .history-from, .history-to {
      font-size: 0.7rem;
      font-weight: 700;
      padding: 0.125rem 0.375rem;
      border-radius: 4px;
      background: white;
      border: 1px solid #e2e8f0;
    }

    .history-from {
      color: #ef4444;
    }

    .history-to {
      color: #10b981;
    }

    .history-meta {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 0.65rem;
      color: #64748b;
    }

    .history-user {
      font-weight: 600;
    }

    .history-date {
      color: #94a3b8;
    }

    .history-user::after {
      content: '•';
      margin-left: 0.5rem;
      color: #cbd5e1;
    }
  `]
})
export class TaskStatusComponent implements OnInit, OnDestroy {
  @Input() task!: Task;
  @Input() showHistory: boolean = false;
  @Output() statusUpdated = new EventEmitter<Task>();

  availableTransitions: TaskStatus[] = [];
  selectedStatus: TaskStatus | null = null;
  statusComment: string = '';
  progressPercent: number = 0;
  actualHours: number = 0;
  statusHistory: any[] = [];
  initialProgressPercent: number = 0;
  progressChanged: boolean = false;

  // Timer properties
  isTimerRunning: boolean = false;
  isTimerPaused: boolean = false;
  timerStartTime: Date | null = null;
  timerElapsedSeconds: number = 0;
  timerInterval: any = null;

  private message = inject(NzMessageService);

  constructor(public taskService: TaskService) {}

  ngOnInit() {
    this.progressPercent = this.task.progressPercent || 0;
    this.initialProgressPercent = this.progressPercent;
    this.actualHours = this.task.actualHours || 0;
    this.loadAvailableTransitions();
    if (this.showHistory && this.task.id) {
      this.loadStatusHistory();
    }
    // Load timer state from localStorage
    this.loadTimerState();
  }

  ngOnDestroy() {
    // Clear timer interval when component is destroyed
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
    }
  }

  getRemainingHours(): number {
    const estimated = this.task.estimatedHours || 0;
    const actual = this.actualHours || 0;
    const remaining = estimated - actual;
    return Math.max(0, remaining);
  }

  // Timer methods
  startTimer() {
    this.isTimerRunning = true;
    this.timerStartTime = new Date();
    this.timerElapsedSeconds = 0;
    
    // Save timer state to localStorage
    this.saveTimerState();
    
    // Start interval to update timer every second
    this.timerInterval = setInterval(() => {
      this.timerElapsedSeconds++;
      this.saveTimerState();
    }, 1000);

    // Auto-change status to "In Progress" if not already
    if (this.task.status !== 'In Progress') {
      const confirmChange = confirm('Start work will change task status to "In Progress". Continue?');
      if (confirmChange) {
        this.selectedStatus = TaskStatus.IN_PROGRESS;
        this.updateStatus();
      }
    }
  }

  pauseTimer() {
    if (!this.isTimerRunning) return;

    // Pause the timer (keep elapsed time)
    this.isTimerRunning = false;
    this.isTimerPaused = true;
    clearInterval(this.timerInterval);
    
    // Calculate hours worked in this session
    const hoursWorked = this.timerElapsedSeconds / 3600;
    const newActualHours = (this.task.actualHours || 0) + hoursWorked;
    
    // Round to 4 decimal places for precision
    this.actualHours = Math.round(newActualHours * 10000) / 10000;
    
    // Create time log entry with session details
    const timeLogDto: CreateTimeLogDto = {
      taskId: this.task.id,
      hoursSpent: Math.round(hoursWorked * 10000) / 10000,
      logDate: new Date().toISOString(),
      description: `Work session - ${this.formatTimerDisplay()}`
    };
    
    // Save time log to database
    this.taskService.createTimeLog(this.task.id, timeLogDto).subscribe(
      timeLog => {
        console.log('Time log created:', timeLog);
        
        // Update task's actual hours
        const hours = this.getHoursFromLog(timeLog);
        this.task.actualHours = hours + (this.task.actualHours || 0);
        this.actualHours = this.task.actualHours;
        this.statusUpdated.emit(this.task);
        
        // Reset elapsed seconds since we saved the hours
        this.timerElapsedSeconds = 0;
        
        // Save paused state to localStorage
        this.saveTimerState();
        
        console.log(`Paused and saved ${hoursWorked.toFixed(4)} hours to database. Total: ${this.actualHours}h`);
      },
      error => {
        console.error('Error saving time log on pause:', error);
        this.message.error('Failed to save time log: ' + (error.error?.message || 'Unknown error'));
      }
    );
  }

  resumeTimer() {
    if (!this.isTimerPaused) return;

    // Resume the timer
    this.isTimerRunning = true;
    this.isTimerPaused = false;
    
    // Restart interval
    this.timerInterval = setInterval(() => {
      this.timerElapsedSeconds++;
      this.saveTimerState();
    }, 1000);
    
    // Save resumed state
    this.saveTimerState();
  }

  stopTimer() {
    if (!this.isTimerRunning && !this.isTimerPaused) return;

    // Stop the timer
    this.isTimerRunning = false;
    this.isTimerPaused = false;
    clearInterval(this.timerInterval);
    
    // If there are unsaved seconds (resumed and working), save them
    if (this.timerElapsedSeconds > 0) {
      // Calculate hours worked in this session
      const hoursWorked = this.timerElapsedSeconds / 3600;
      
      // Create time log entry for the final session
      const timeLogDto: CreateTimeLogDto = {
        taskId: this.task.id,
        hoursSpent: Math.round(hoursWorked * 10000) / 10000,
        logDate: new Date().toISOString(),
        description: `Final work session - ${this.formatTimerDisplay()}`
      };
      
      // Save time log to database
      this.taskService.createTimeLog(this.task.id, timeLogDto).subscribe(
        timeLog => {
          console.log('Final time log created:', timeLog);
          
          // Update task's actual hours
          const hours = this.getHoursFromLog(timeLog);
          this.task.actualHours = hours + (this.task.actualHours || 0);
          this.actualHours = this.task.actualHours;
          this.statusUpdated.emit(this.task);
          
          this.message.success(`Timer stopped and saved ${hoursWorked.toFixed(4)} hours!`);
          
          // Clear timer state
          this.clearTimerState();
          
          // Reset timer
          this.timerStartTime = null;
          this.timerElapsedSeconds = 0;
        },
        error => {
          console.error('Error saving final time log:', error);
          this.message.error('Failed to save time log: ' + (error.error?.message || 'Unknown error'));
        }
      );
    } else {
      // No unsaved time, just show success message
      this.message.info('Timer stopped. All hours already saved!');
      
      // Clear timer state
      this.clearTimerState();
      
      // Reset timer
      this.timerStartTime = null;
      this.timerElapsedSeconds = 0;
    }
  }

  getTimerLabel(): string {
    if (this.isTimerPaused) {
      return 'Paused';
    } else if (this.isTimerRunning) {
      return 'Working Time';
    } else {
      return 'Not Started';
    }
  }

  formatTimerDisplay(): string {
    if (!this.isTimerRunning && !this.isTimerPaused) {
      return '00:00:00';
    }
    
    const hours = Math.floor(this.timerElapsedSeconds / 3600);
    const minutes = Math.floor((this.timerElapsedSeconds % 3600) / 60);
    const seconds = this.timerElapsedSeconds % 60;
    
    return `${this.pad(hours)}:${this.pad(minutes)}:${this.pad(seconds)}`;
  }

  formatTime(date: Date): string {
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  }

  pad(num: number): string {
    return num.toString().padStart(2, '0');
  }

  formatTotalHours(hours: number): string {
    if (!hours || hours === 0) {
      return '0h 0m 0s';
    }
    
    // Convert to total seconds for precise calculation
    const totalSeconds = Math.round(hours * 3600);
    
    const wholeHours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    
    // Build display string
    let result = '';
    
    if (wholeHours > 0) {
      result += `${wholeHours}h `;
    }
    
    if (minutes > 0 || wholeHours > 0) {
      result += `${minutes}m `;
    }
    
    result += `${seconds}s`;
    
    return result.trim();
  }

  getHoursFromLog(log: TimeLog): number {
    // New timer-based system: calculate from durationSeconds or startTime/endTime
    if (log.durationSeconds !== undefined && log.durationSeconds !== null) {
      return log.durationSeconds / 3600; // Convert seconds to hours
    }
    if (log.startTime && log.endTime) {
      const start = new Date(log.startTime);
      const end = new Date(log.endTime);
      return (end.getTime() - start.getTime()) / (1000 * 3600); // Convert ms to hours
    }
    // Legacy system: use hoursSpent
    return log.hoursSpent || 0;
  }

  saveTimerState() {
    const state = {
      taskId: this.task.id,
      isRunning: this.isTimerRunning,
      isPaused: this.isTimerPaused,
      startTime: this.timerStartTime?.toISOString(),
      elapsedSeconds: this.timerElapsedSeconds
    };
    localStorage.setItem(`timer_task_${this.task.id}`, JSON.stringify(state));
  }

  loadTimerState() {
    const stateStr = localStorage.getItem(`timer_task_${this.task.id}`);
    if (!stateStr) return;
    
    try {
      const state = JSON.parse(stateStr);
      
      if (state.startTime) {
        this.timerStartTime = new Date(state.startTime);
        this.timerElapsedSeconds = state.elapsedSeconds || 0;
        
        if (state.isPaused) {
          // Timer is paused - restore paused state
          this.isTimerPaused = true;
          this.isTimerRunning = false;
        } else if (state.isRunning) {
          // Timer is running - calculate elapsed time since start
          this.isTimerRunning = true;
          this.isTimerPaused = false;
          
          const now = new Date();
          const timeSinceStart = Math.floor((now.getTime() - this.timerStartTime.getTime()) / 1000);
          this.timerElapsedSeconds = timeSinceStart;
          
          // Restart interval
          this.timerInterval = setInterval(() => {
            this.timerElapsedSeconds++;
            this.saveTimerState();
          }, 1000);
        }
      }
    } catch (e) {
      console.error('Error loading timer state:', e);
    }
  }

  clearTimerState() {
    localStorage.removeItem(`timer_task_${this.task.id}`);
  }

  updateActualHours() {
    if (this.actualHours === (this.task.actualHours || 0)) {
      return; // No change
    }

    this.taskService.update(this.task.id, { actualHours: this.actualHours }).subscribe(
      taskWithHours => {
        this.task.actualHours = taskWithHours.actualHours;
        this.statusUpdated.emit(taskWithHours);
        this.message.success('Actual hours updated successfully!');
      },
      error => {
        console.error('Error updating actual hours:', error);
        this.message.error('Failed to update actual hours: ' + (error.error?.message || 'Unknown error'));
      }
    );
  }

  loadAvailableTransitions() {
    this.availableTransitions = this.taskService.getStatusTransitions(this.task.status);
  }

  loadStatusHistory() {
    this.taskService.getTaskHistory(this.task.id).subscribe(
      history => {
        this.statusHistory = history.filter(h => h.fieldChanged === 'status');
      }
    );
  }

  selectStatus(status: TaskStatus) {
    this.selectedStatus = status;
  }

  updateStatus() {
    if (!this.selectedStatus) return;

    const updateDto: UpdateTaskStatusDto = {
      status: this.selectedStatus,
      progressPercent: this.progressPercent,
      comment: this.statusComment
    };

    this.taskService.updateStatus(this.task.id, updateDto).subscribe(
      updatedTask => {
        // Update the local task object
        this.task.status = updatedTask.status;
        this.task.progressPercent = updatedTask.progressPercent;
        
        // If actualHours changed, update the task
        if (this.actualHours !== this.task.actualHours) {
          this.taskService.update(this.task.id, { actualHours: this.actualHours }).subscribe(
            taskWithHours => {
              this.task.actualHours = taskWithHours.actualHours;
              this.statusUpdated.emit(taskWithHours);
            },
            error => {
              console.error('Error updating actual hours:', error);
            }
          );
        }
        
        // Reload available transitions for the new status
        this.loadAvailableTransitions();
        
        // Update initial progress to new value
        this.initialProgressPercent = updatedTask.progressPercent || 0;
        this.progressPercent = this.initialProgressPercent;
        this.progressChanged = false;
        
        // Emit the updated task
        this.statusUpdated.emit(updatedTask);
        
        // Reset the form
        this.resetForm();
        
        // Reload history if needed
        if (this.showHistory) {
          this.loadStatusHistory();
        }
      },
      error => {
        console.error('Error updating status:', error);
        this.message.error('Failed to update status: ' + (error.error?.message || 'Unknown error'));
      }
    );
  }

  cancel() {
    this.resetForm();
  }

  resetForm() {
    this.selectedStatus = null;
    this.statusComment = '';
    this.progressPercent = this.task.progressPercent || 0;
  }

  formatDate(date: string): string {
    return new Date(date).toLocaleString();
  }

  getProgressGradient(): string {
    const percent = this.task.progressPercent || 0;
    if (percent === 0) {
      return 'conic-gradient(#e2e8f0 0deg, #e2e8f0 360deg)';
    }
    const degrees = (percent / 100) * 360;
    return `conic-gradient(#667eea 0deg, #764ba2 ${degrees}deg, #e2e8f0 ${degrees}deg)`;
  }

  onProgressChange() {
    this.progressChanged = this.progressPercent !== this.initialProgressPercent;
  }

  updateProgressOnly() {
    // Use the general update method instead of updateStatus to avoid status transition validation
    this.taskService.update(this.task.id, { progressPercent: this.progressPercent }).subscribe(
      updatedTask => {
        this.statusUpdated.emit(updatedTask);
        this.initialProgressPercent = this.progressPercent;
        this.progressChanged = false;
        this.task.progressPercent = this.progressPercent;
        if (this.showHistory) {
          this.loadStatusHistory();
        }
      },
      error => {
        console.error('Error updating progress:', error);
        this.message.error('Failed to update progress: ' + (error.error?.message || 'Unknown error'));
      }
    );
  }

  resetProgress() {
    this.progressPercent = this.initialProgressPercent;
    this.progressChanged = false;
  }
}