import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TaskService, TimeLog } from '../../../core/services/task.service';

@Component({
  selector: 'app-task-time-history',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="time-history-container">
      <div class="history-header">
        <div class="header-content">
          <svg class="header-icon" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <polyline points="12 6 12 12 16 14"/>
          </svg>
          <h3>Time History</h3>
          <span class="time-count">{{ timeLogs.length }} sessions</span>
        </div>
        <button (click)="refreshHistory()" class="btn-refresh" [disabled]="loading">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" [class.spin]="loading">
            <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2"/>
          </svg>
          Refresh
        </button>
      </div>

      <!-- Loading State -->
      <div *ngIf="loading" class="loading-state">
        <div class="spinner"></div>
        <p>Loading time history...</p>
      </div>

      <!-- Empty State -->
      <div *ngIf="!loading && timeLogs.length === 0" class="empty-state">
        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="12" cy="12" r="10"/>
          <polyline points="12 6 12 12 16 14"/>
        </svg>
        <h4>No Time Logged Yet</h4>
        <p>Start the timer to track your work sessions.</p>
      </div>

      <!-- Time Logs List -->
      <div *ngIf="!loading && timeLogs.length > 0" class="time-logs-list">
        <div *ngFor="let log of timeLogs; let i = index" class="time-log-item" [class.recent]="i === 0">
          <div class="log-indicator">
            <div class="log-dot"></div>
            <div class="log-line" *ngIf="i < timeLogs.length - 1"></div>
          </div>
          
          <div class="log-content">
            <div class="log-header">
              <span class="log-time">{{ formatHours(getHoursFromLog(log)) }}</span>
              <span class="log-badge" *ngIf="i === 0">Latest</span>
            </div>
            
            <div class="log-details">
              <div class="detail-item">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                  <line x1="16" y1="2" x2="16" y2="6"/>
                  <line x1="8" y1="2" x2="8" y2="6"/>
                  <line x1="3" y1="10" x2="21" y2="10"/>
                </svg>
                <span>{{ formatDate(getDateFromLog(log)) }}</span>
              </div>
              
              <div class="detail-item">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10"/>
                  <polyline points="12 6 12 12 16 14"/>
                </svg>
                <span>{{ formatTime(getDateFromLog(log)) }}</span>
              </div>
              
              <div class="detail-item" *ngIf="log.user">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                  <circle cx="12" cy="7" r="4"/>
                </svg>
                <span>{{ log.user.userName }}</span>
              </div>
            </div>
            
            <div class="log-description" *ngIf="log.description">
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="8" y1="6" x2="21" y2="6"/>
                <line x1="8" y1="12" x2="21" y2="12"/>
                <line x1="8" y1="18" x2="21" y2="18"/>
                <line x1="3" y1="6" x2="3.01" y2="6"/>
                <line x1="3" y1="12" x2="3.01" y2="12"/>
                <line x1="3" y1="18" x2="3.01" y2="18"/>
              </svg>
              {{ log.description }}
            </div>
          </div>
        </div>
      </div>

      <!-- Total Summary -->
      <div *ngIf="!loading && timeLogs.length > 0" class="total-summary">
        <div class="summary-item">
          <span class="summary-label">Total Time Logged</span>
          <span class="summary-value">{{ formatHours(getTotalHours()) }}</span>
        </div>
        <div class="summary-item">
          <span class="summary-label">Average Session</span>
          <span class="summary-value">{{ formatHours(getAverageHours()) }}</span>
        </div>
        <div class="summary-item">
          <span class="summary-label">Total Sessions</span>
          <span class="summary-value">{{ timeLogs.length }}</span>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .time-history-container {
      background: white;
      border-radius: 12px;
      padding: 24px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    }

    .history-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24px;
      padding-bottom: 16px;
      border-bottom: 2px solid #f1f5f9;
    }

    .header-content {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .header-icon {
      color: #8b5cf6;
    }

    .history-header h3 {
      margin: 0;
      font-size: 20px;
      font-weight: 700;
      color: #1e293b;
    }

    .time-count {
      padding: 4px 12px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 600;
    }

    .btn-refresh {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 8px 16px;
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      color: #64748b;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s;
    }

    .btn-refresh:hover:not(:disabled) {
      background: #f8fafc;
      border-color: #cbd5e1;
      color: #475569;
    }

    .btn-refresh:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .btn-refresh svg.spin {
      animation: spin 1s linear infinite;
    }

    @keyframes spin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }

    .loading-state, .empty-state {
      text-align: center;
      padding: 48px 24px;
      color: #94a3b8;
    }

    .spinner {
      width: 40px;
      height: 40px;
      margin: 0 auto 16px;
      border: 3px solid #f1f5f9;
      border-top-color: #8b5cf6;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    .empty-state svg {
      color: #cbd5e1;
      margin-bottom: 16px;
    }

    .empty-state h4 {
      margin: 0 0 8px 0;
      font-size: 16px;
      font-weight: 600;
      color: #64748b;
    }

    .empty-state p {
      margin: 0;
      font-size: 14px;
    }

    .time-logs-list {
      max-height: 500px;
      overflow-y: auto;
      padding-right: 8px;
    }

    .time-logs-list::-webkit-scrollbar {
      width: 6px;
    }

    .time-logs-list::-webkit-scrollbar-track {
      background: #f1f5f9;
      border-radius: 3px;
    }

    .time-logs-list::-webkit-scrollbar-thumb {
      background: #cbd5e1;
      border-radius: 3px;
    }

    .time-logs-list::-webkit-scrollbar-thumb:hover {
      background: #94a3b8;
    }

    .time-log-item {
      display: flex;
      gap: 16px;
      margin-bottom: 8px;
      position: relative;
    }

    .time-log-item.recent .log-content {
      background: linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%);
      border-color: #8b5cf6;
    }

    .log-indicator {
      display: flex;
      flex-direction: column;
      align-items: center;
      flex-shrink: 0;
      width: 20px;
    }

    .log-dot {
      width: 12px;
      height: 12px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border-radius: 50%;
      border: 3px solid white;
      box-shadow: 0 0 0 2px #e2e8f0;
      z-index: 1;
    }

    .time-log-item.recent .log-dot {
      width: 16px;
      height: 16px;
      box-shadow: 0 0 0 3px #e2e8f0, 0 0 12px rgba(139, 92, 246, 0.4);
      animation: pulse 2s ease-in-out infinite;
    }

    @keyframes pulse {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.1); }
    }

    .log-line {
      width: 2px;
      flex: 1;
      background: #e2e8f0;
      margin-top: 4px;
    }

    .log-content {
      flex: 1;
      padding: 16px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      transition: all 0.2s;
    }

    .log-content:hover {
      background: white;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
    }

    .log-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
    }

    .log-time {
      font-size: 18px;
      font-weight: 700;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }

    .log-badge {
      padding: 4px 10px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border-radius: 8px;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .log-details {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      margin-bottom: 8px;
    }

    .detail-item {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      color: #64748b;
    }

    .detail-item svg {
      color: #94a3b8;
      flex-shrink: 0;
    }

    .log-description {
      display: flex;
      align-items: start;
      gap: 8px;
      margin-top: 12px;
      padding-top: 12px;
      border-top: 1px solid #e2e8f0;
      font-size: 13px;
      color: #64748b;
      font-style: italic;
    }

    .log-description svg {
      color: #94a3b8;
      flex-shrink: 0;
      margin-top: 2px;
    }

    .total-summary {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 16px;
      margin-top: 24px;
      padding-top: 24px;
      border-top: 2px solid #f1f5f9;
    }

    .summary-item {
      text-align: center;
      padding: 16px;
      background: linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%);
      border-radius: 10px;
    }

    .summary-label {
      display: block;
      font-size: 12px;
      color: #94a3b8;
      margin-bottom: 8px;
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .summary-value {
      display: block;
      font-size: 20px;
      font-weight: 700;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }
  `]
})
export class TaskTimeHistoryComponent implements OnInit {
  @Input() taskId!: number;
  
  timeLogs: TimeLog[] = [];
  loading = false;

  constructor(private taskService: TaskService) {}

  ngOnInit() {
    this.loadTimeHistory();
  }

  loadTimeHistory() {
    this.loading = true;
    this.taskService.getTimeLogs(this.taskId).subscribe(
      logs => {
        this.timeLogs = logs;
        this.loading = false;
      },
      error => {
        console.error('Error loading time history:', error);
        this.loading = false;
      }
    );
  }

  refreshHistory() {
    this.loadTimeHistory();
  }

  formatHours(hours: number): string {
    if (!hours || hours === 0) {
      return '0h 0m';
    }
    
    const totalSeconds = Math.round(hours * 3600);
    const wholeHours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    
    if (wholeHours > 0) {
      return `${wholeHours}h ${minutes}m ${seconds}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds}s`;
    } else {
      return `${seconds}s`;
    }
  }

  formatDate(date: string): string {
    const d = new Date(date);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (d.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (d.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
  }

  formatTime(date: string): string {
    return new Date(date).toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true 
    });
  }

  getTotalHours(): number {
    return this.timeLogs.reduce((sum, log) => sum + this.getHoursFromLog(log), 0);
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

  getDateFromLog(log: TimeLog): string {
    // New timer-based system: use startTime
    if (log.startTime) {
      return log.startTime;
    }
    // Legacy system: use logDate
    return log.logDate || log.createdDate;
  }

  getAverageHours(): number {
    if (this.timeLogs.length === 0) return 0;
    return this.getTotalHours() / this.timeLogs.length;
  }
}
