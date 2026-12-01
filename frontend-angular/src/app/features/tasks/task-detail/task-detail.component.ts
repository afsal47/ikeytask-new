import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NzMessageModule, NzMessageService } from 'ng-zorro-antd/message';
import { ActivatedRoute, Router } from '@angular/router';
import { Task, TaskService, TaskComment } from '../../../core/services/task.service';
import { AuthService } from '../../../core/services/auth.service';
import { TaskStatusComponent } from '../task-status/task-status.component';
import { TaskReviewComponent } from '../task-review/task-review.component';
import { TaskTimeHistoryComponent } from '../task-time-history/task-time-history.component';

@Component({
  selector: 'app-task-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, NzMessageModule, TaskStatusComponent, TaskReviewComponent, TaskTimeHistoryComponent],
  providers: [NzMessageService],
  template: `
    <div class="task-detail-container" *ngIf="task">
      <!-- Header -->
      <div class="task-header-card">
        <div class="header-top">
          <button (click)="goBack()" class="back-button">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7"/>
            </svg>
            Back to Tasks
          </button>
          <div class="task-id-badge">#{{ task.id }}</div>
        </div>
        
        <div class="header-content">
          <div class="header-main">
            <h1 class="task-title">{{ task.taskTitle }}</h1>
            <div class="status-and-priority">
              <span class="status-pill" [style.backgroundColor]="taskService.getStatusColor(task.status)">
                {{ task.status }}
              </span>
              <span class="priority-pill" [style.backgroundColor]="taskService.getPriorityColor(task.priority) + '20'" 
                    [style.color]="taskService.getPriorityColor(task.priority)"
                    [style.borderColor]="taskService.getPriorityColor(task.priority)">
                {{ task.priority }} Priority
              </span>
              <span class="type-pill">
                {{ task.taskType }}
              </span>
            </div>
            <div class="task-description" *ngIf="task.taskDescription" [innerHTML]="task.taskDescription"></div>
          </div>
        </div>

        <!-- Task Info Grid -->
        <div class="info-grid">
          <div class="info-card">
            <div class="info-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
            </div>
            <div class="info-content">
              <span class="info-label">Assigned To</span>
              <p class="info-value">{{ task.assignee?.userName || 'Unassigned' }}</p>
              <span class="info-email" *ngIf="task.assignee">{{ task.assignee.email }}</span>
            </div>
          </div>

          <div class="info-card">
            <div class="info-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                <path d="M22 4L12 14.01l-3-3"/>
              </svg>
            </div>
            <div class="info-content">
              <span class="info-label">Reviewer</span>
              <p class="info-value">{{ task.reviewer?.userName || 'Not assigned' }}</p>
              <span class="info-email" *ngIf="task.reviewer">{{ task.reviewer.email }}</span>
            </div>
          </div>

          <div class="info-card">
            <div class="info-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                <line x1="16" y1="2" x2="16" y2="6"/>
                <line x1="8" y1="2" x2="8" y2="6"/>
                <line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
            </div>
            <div class="info-content">
              <span class="info-label">Due Date</span>
              <p class="info-value">{{ task.dueDate ? formatDate(task.dueDate) : 'No due date' }}</p>
              <span class="info-email" *ngIf="task.dueDate">
                {{ getDaysRemaining(task.dueDate) }}
              </span>
            </div>
          </div>

          <div class="info-card">
            <div class="info-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/>
                <polyline points="12 6 12 12 16 14"/>
              </svg>
            </div>
            <div class="info-content">
              <span class="info-label">Created Date</span>
              <p class="info-value">{{ formatDate(task.createdDate) }}</p>
              <span class="info-email">
                {{ getTimeSinceCreation(task.createdDate) }}
              </span>
            </div>
          </div>

          <div class="info-card">
            <div class="info-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                <polyline points="9 22 9 12 15 12 15 22"/>
              </svg>
            </div>
            <div class="info-content">
              <span class="info-label">Project</span>
              <p class="info-value">{{ task.project?.projectName || 'No project' }}</p>
              <span class="info-email" *ngIf="task.creator">Created by {{ task.creator.userName }}</span>
            </div>
          </div>
        </div>

        <!-- Progress Section -->
        <div class="progress-section">
          <div class="progress-header">
            <span class="progress-title">Task Progress</span>
            <span class="progress-percentage">{{ task.progressPercent || 0 }}%</span>
          </div>
          <div class="progress-bar-container">
            <div class="progress-bar-fill" [style.width.%]="task.progressPercent || 0"></div>
          </div>
          <div class="hours-info">
            <div class="hours-item">
              <span class="hours-label">Estimated</span>
              <span class="hours-value">{{ task.estimatedHours || 0 }}h</span>
            </div>
            <div class="hours-divider"></div>
            <div class="hours-item">
              <span class="hours-label">Actual</span>
              <span class="hours-value">{{ task.actualHours || 0 }}h</span>
            </div>
            <div class="hours-divider"></div>
            <div class="hours-item">
              <span class="hours-label">Remaining</span>
              <span class="hours-value">{{ getRemainingHours() }}h</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Tab Navigation -->
      <div class="tabs-container">
        <div class="tabs-nav">
          <button
            (click)="activeTab = 'status'"
            [class.active]="activeTab === 'status'"
            class="tab-button">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 2L2 7v10c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-10-5z"/>
            </svg>
            Status Management
          </button>
          <button
            (click)="activeTab = 'review'"
            [class.active]="activeTab === 'review'"
            class="tab-button">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
              <path d="M22 4L12 14.01l-3-3"/>
            </svg>
            Review
            <span
              *ngIf="task.reviewStatus && task.reviewStatus !== 'Pending'"
              class="review-badge"
              [class.approved]="task.reviewStatus === 'Approved'"
              [class.rejected]="task.reviewStatus === 'Rejected'"
              [class.changes]="task.reviewStatus === 'Changes Requested'">
              {{ task.reviewStatus }}
            </span>
          </button>
          <button
            (click)="activeTab = 'comments'"
            [class.active]="activeTab === 'comments'"
            class="tab-button">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
            Comments
            <span class="count-badge">{{ task.comments?.length || 0 }}</span>
          </button>
          <button
            (click)="activeTab = 'history'"
            [class.active]="activeTab === 'history'"
            class="tab-button">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <polyline points="12 6 12 12 16 14"/>
            </svg>
            History
          </button>
        </div>

        <!-- Tab Content -->
        <div class="tab-content">
          <!-- Status Management Tab -->
          <div *ngIf="activeTab === 'status'">
            <app-task-status
              [task]="task"
              [showHistory]="false"
              (statusUpdated)="onStatusUpdated($event)">
            </app-task-status>
          </div>

          <!-- Review Tab -->
          <div *ngIf="activeTab === 'review'">
            <app-task-review
              [task]="task"
              [currentUserId]="currentUserId"
              (reviewSubmitted)="onReviewSubmitted($event)"
              (reviewerAssigned)="onReviewerAssigned($event)">
            </app-task-review>
          </div>

          <!-- Comments Tab -->
          <div *ngIf="activeTab === 'comments'" class="comments-container">
            <!-- Add Comment Card -->
            <div class="comment-card">
              <div class="comment-header">
                <svg class="comment-icon" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                </svg>
                <h4 class="comment-title">Add Comment</h4>
              </div>
              <div class="comment-form">
                <textarea
                  [(ngModel)]="newComment"
                  rows="2"
                  class="comment-textarea"
                  placeholder="Share your thoughts, updates, or feedback...">
                </textarea>
                <button
                  (click)="addComment()"
                  [disabled]="!newComment.trim()"
                  class="comment-submit-btn">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M22 2L11 13"/>
                    <path d="M22 2l-7 20-4-9-9-4 20-7z"/>
                  </svg>
                  Post Comment
                </button>
              </div>
            </div>

            <!-- Comments List Card -->
            <div class="comment-card comments-list-card">
              <div class="comment-header">
                <svg class="comment-icon" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
                </svg>
                <h4 class="comment-title">Comments <span class="comment-count">{{ task.comments?.length || 0 }}</span></h4>
              </div>
              
              <div class="comments-list">
                <div *ngFor="let comment of task.comments" class="comment-item" [class.comment-system]="isStatusChangeComment(comment)">
                  <div class="comment-avatar" [class.avatar-system]="isStatusChangeComment(comment)">
                    <svg *ngIf="!isStatusChangeComment(comment)" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                      <circle cx="12" cy="7" r="4"/>
                    </svg>
                    <svg *ngIf="isStatusChangeComment(comment)" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <circle cx="12" cy="12" r="10"/>
                      <path d="M12 6v6l4 2"/>
                    </svg>
                  </div>
                  <div class="comment-content">
                    <div class="comment-meta">
                      <span class="comment-author" [class.system-label]="isStatusChangeComment(comment)">
                        {{ isStatusChangeComment(comment) ? 'System Update' : comment.user?.userName }}
                      </span>
                      <span class="comment-date">{{ formatDate(comment.createdDate) }}</span>
                    </div>
                    
                    <!-- Status Change Comment -->
                    <div *ngIf="isStatusChangeComment(comment)" class="status-change-comment">
                      <div class="status-change-header">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <polyline points="16 18 22 12 16 6"/>
                          <polyline points="8 6 2 12 8 18"/>
                        </svg>
                        <span>Status Changed</span>
                      </div>
                      <div class="status-change-flow">
                        <span class="status-from">{{ getStatusChangeDetails(comment).from }}</span>
                        <svg class="status-arrow" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <path d="M5 12h14M12 5l7 7-7 7"/>
                        </svg>
                        <span class="status-to">{{ getStatusChangeDetails(comment).to }}</span>
                      </div>
                      <div class="status-comment-note" *ngIf="getStatusChangeDetails(comment).note">
                        <span class="note-label">Note:</span>
                        <span class="note-text">{{ getStatusChangeDetails(comment).note }}</span>
                      </div>
                      <div class="status-by">
                        by {{ comment.user?.userName }}
                      </div>
                    </div>
                    
                    <!-- Regular Comment -->
                    <p *ngIf="!isStatusChangeComment(comment)" class="comment-text">{{ comment.commentText }}</p>
                  </div>
                </div>
                
                <div *ngIf="!task.comments || task.comments.length === 0" class="no-comments">
                  <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                  </svg>
                  <p class="no-comments-text">No comments yet</p>
                  <p class="no-comments-subtext">Be the first to share your thoughts!</p>
                </div>
              </div>
            </div>
          </div>

          <!-- History Tab -->
          <div *ngIf="activeTab === 'history'" class="history-container">
            <!-- Time History Component -->
            <app-task-time-history [taskId]="task.id"></app-task-time-history>

            <div class="history-card">
              <div class="history-header">
                <svg class="history-icon" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
                  <path d="M3 3v5h5"/>
                  <path d="M12 7v5l4 2"/>
                </svg>
                <h4 class="history-title">Change History <span class="history-count">{{ taskHistory.length || 0 }}</span></h4>
              </div>
              
              <div class="history-timeline">
                <div *ngFor="let history of taskHistory; let i = index; let last = last" class="timeline-item">
                  <div class="timeline-marker" [class.timeline-marker-last]="last">
                    <div class="timeline-dot"></div>
                    <div class="timeline-line" *ngIf="!last"></div>
                  </div>
                  
                  <div class="timeline-content">
                    <div class="timeline-header">
                      <div class="timeline-field-badge">
                        <svg *ngIf="history.fieldChanged === 'status'" xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <circle cx="12" cy="12" r="10"/>
                          <path d="M12 6v6l4 2"/>
                        </svg>
                        <svg *ngIf="history.fieldChanged === 'priority'" xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                        </svg>
                        <svg *ngIf="history.fieldChanged !== 'status' && history.fieldChanged !== 'priority'" xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                        </svg>
                        {{ history.fieldChanged }}
                      </div>
                      <span class="timeline-date">{{ formatDate(history.changedDate) }}</span>
                    </div>
                    
                    <div class="timeline-change">
                      <div class="change-values">
                        <span class="old-value">{{ history.oldValue || 'empty' }}</span>
                        <svg class="change-arrow" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <path d="M5 12h14M12 5l7 7-7 7"/>
                        </svg>
                        <span class="new-value">{{ history.newValue }}</span>
                      </div>
                    </div>
                    
                    <div class="timeline-user">
                      <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                        <circle cx="12" cy="7" r="4"/>
                      </svg>
                      {{ history.user?.userName }}
                    </div>
                  </div>
                </div>
                
                <div *ngIf="!taskHistory || taskHistory.length === 0" class="no-history">
                  <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
                    <path d="M3 3v5h5"/>
                    <path d="M12 7v5l4 2"/>
                  </svg>
                  <p class="no-history-text">No history available</p>
                  <p class="no-history-subtext">Changes to this task will appear here</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Loading State -->
    <div *ngIf="loading" class="loading-container">
      <div class="loading-spinner"></div>
      <div class="text-gray-500 mt-4">Loading task details...</div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      padding: 0.5rem 0;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }

    /* Prevent flickering and improve performance */
    * {
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
    }

    .task-detail-container * {
      will-change: auto;
    }

    .task-detail-container {
      max-width: 1000px;
      margin: 0 auto;
      padding: 0 0.75rem;
      animation: fadeInUp 0.4s ease-out;
    }

    @keyframes fadeInUp {
      from {
        opacity: 0;
        transform: translateY(20px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .task-header-card {
      background: white;
      border-radius: 12px;
      padding: 1rem;
      margin-bottom: 0.75rem;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.2);
      position: relative;
      overflow: hidden;
    }

    .task-header-card::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 3px;
      background: linear-gradient(90deg, #667eea, #764ba2, #f093fb);
    }

    .header-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.75rem;
    }

    .back-button {
      display: flex;
      align-items: center;
      gap: 0.375rem;
      padding: 0.375rem 0.75rem;
      background: #f1f5f9;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      color: #475569;
      font-weight: 600;
      font-size: 0.75rem;
      cursor: pointer;
      transition: all 0.2s;
    }

    .back-button:hover {
      background: #e2e8f0;
      transform: translateX(-2px);
    }

    .back-button svg {
      width: 16px;
      height: 16px;
    }

    .task-id-badge {
      padding: 0.375rem 0.75rem;
      background: linear-gradient(135deg, #667eea, #764ba2);
      color: white;
      border-radius: 16px;
      font-weight: 700;
      font-size: 0.75rem;
      box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);
    }

    .task-title {
      font-size: 1.25rem;
      font-weight: 800;
      color: #0f172a;
      margin: 0 0 0.5rem 0;
      line-height: 1.2;
      letter-spacing: -0.025em;
    }

    .status-and-priority {
      display: flex;
      gap: 0.375rem;
      margin-bottom: 0.5rem;
      flex-wrap: wrap;
      align-items: center;
    }

    .status-pill {
      padding: 0.2rem 0.5rem;
      color: white;
      border-radius: 12px;
      font-size: 0.65rem;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .priority-pill {
      padding: 0.2rem 0.5rem;
      border-radius: 12px;
      font-size: 0.65rem;
      font-weight: 700;
      border: 1.5px solid;
      display: inline-flex;
      align-items: center;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .type-pill {
      padding: 0.2rem 0.5rem;
      background: #f1f5f9;
      color: #475569;
      border-radius: 12px;
      font-size: 0.65rem;
      font-weight: 700;
      border: 1px solid #e2e8f0;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .task-description {
      color: #64748b;
      line-height: 1.5;
      margin-top: 0.5rem;
      font-size: 0.8rem;
      background: #f8fafc;
      padding: 0.5rem 0.625rem;
      border-radius: 6px;
      border-left: 2px solid #667eea;
    }

    .info-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: 0.375rem;
      margin: 0.5rem 0;
    }

    .info-card {
      display: flex;
      gap: 0.375rem;
      padding: 0.375rem 0.5rem;
      background: #f8fafc;
      border-radius: 6px;
      transition: all 0.2s;
      border: 1px solid #e2e8f0;
    }

    .info-card:hover {
      background: #f1f5f9;
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
    }

    .info-icon {
      width: 20px;
      height: 20px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #667eea, #764ba2);
      border-radius: 4px;
      color: white;
      flex-shrink: 0;
    }

    .info-icon svg {
      width: 11px;
      height: 11px;
    }

    .info-content {
      flex: 1;
      min-width: 0;
    }

    .info-label {
      font-size: 0.5rem;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      display: block;
      margin-bottom: 0.1rem;
      font-weight: 600;
    }

    .info-value {
      font-size: 0.65rem;
      font-weight: 700;
      color: #0f172a;
      margin: 0;
      line-height: 1.1;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .info-email {
      font-size: 0.55rem;
      color: #64748b;
      display: block;
      margin-top: 0.1rem;
      font-weight: 500;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .progress-section {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border-radius: 8px;
      padding: 0.625rem 0.75rem;
      color: white;
      margin-top: 0.5rem;
    }

    .progress-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.5rem;
    }

    .progress-title {
      font-weight: 700;
      font-size: 0.7rem;
      letter-spacing: -0.025em;
      text-transform: uppercase;
      opacity: 0.95;
    }

    .progress-percentage {
      font-size: 1rem;
      font-weight: 800;
    }

    .progress-bar-container {
      height: 6px;
      background: rgba(255, 255, 255, 0.2);
      border-radius: 3px;
      overflow: hidden;
      margin-bottom: 0.625rem;
    }

    .progress-bar-fill {
      height: 100%;
      background: white;
      border-radius: 3px;
      transition: width 0.6s cubic-bezier(0.4, 0, 0.2, 1);
    }

    .hours-info {
      display: flex;
      justify-content: space-around;
      align-items: center;
      gap: 0.5rem;
    }

    .hours-item {
      text-align: center;
      padding: 0.375rem 0.5rem;
      background: rgba(255, 255, 255, 0.1);
      border-radius: 5px;
      flex: 1;
      transition: all 0.2s;
    }

    .hours-item:hover {
      background: rgba(255, 255, 255, 0.2);
    }

    .hours-label {
      display: block;
      font-size: 0.6rem;
      opacity: 0.85;
      margin-bottom: 0.125rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .hours-value {
      font-size: 0.875rem;
      font-weight: 800;
    }

    .hours-divider {
      width: 1px;
      height: 24px;
      background: rgba(255, 255, 255, 0.3);
    }

    .tabs-container {
      background: white;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.2);
    }

    .tabs-nav {
      display: flex;
      background: #f8fafc;
      padding: 0.375rem;
      gap: 0.375rem;
      border-bottom: 1px solid #e2e8f0;
    }

    .tab-button {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.375rem;
      padding: 0.5rem 0.75rem;
      border: none;
      background: transparent;
      color: #64748b;
      font-weight: 600;
      font-size: 0.75rem;
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.2s;
    }

    .tab-button:hover {
      color: #475569;
      background: #f1f5f9;
    }

    .tab-button.active {
      background: white;
      color: #667eea;
      box-shadow: 0 2px 8px rgba(102, 126, 234, 0.15);
    }

    .tab-button svg {
      width: 14px;
      height: 14px;
    }

    .count-badge {
      padding: 0.125rem 0.5rem;
      background: #e2e8f0;
      color: #64748b;
      border-radius: 10px;
      font-size: 0.65rem;
      font-weight: 700;
      margin-left: 0.25rem;
    }

    .tab-button.active .count-badge {
      background: #667eea;
      color: white;
    }

    .review-badge {
      padding: 0.125rem 0.5rem;
      border-radius: 10px;
      font-size: 0.65rem;
      font-weight: 700;
      margin-left: 0.25rem;
    }

    .review-badge.approved {
      background: #10b981;
      color: white;
    }

    .review-badge.rejected {
      background: #ef4444;
      color: white;
    }

    .review-badge.changes {
      background: #f59e0b;
      color: white;
    }

    .tab-content {
      padding: 1rem;
      min-height: 250px;
    }

    .loading-container {
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      min-height: 60vh;
    }

    .loading-spinner {
      width: 48px;
      height: 48px;
      border: 3px solid #f1f5f9;
      border-top: 3px solid #667eea;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    @media (max-width: 1024px) {
      .task-detail-container {
        padding: 0 0.625rem;
      }
      
      .info-grid {
        grid-template-columns: repeat(2, 1fr);
      }
    }

    @media (max-width: 768px) {
      .task-header-card {
        padding: 0.875rem;
      }

      .task-title {
        font-size: 1.25rem;
      }

      .info-grid {
        grid-template-columns: 1fr;
      }

      .tabs-nav {
        overflow-x: auto;
      }

      .tab-button {
        white-space: nowrap;
      }

      .hours-divider {
        display: none;
      }

      .tab-content {
        padding: 0.875rem;
      }
    }

    @media (max-width: 480px) {
      :host {
        padding: 0.375rem 0;
      }

      .task-title {
        font-size: 1.125rem;
      }

      .task-header-card {
        padding: 0.75rem;
      }

      .header-top {
        flex-wrap: wrap;
        gap: 0.5rem;
      }

      .progress-section {
        padding: 0.875rem;
      }

      .hours-info {
        flex-wrap: wrap;
      }

      .tab-content {
        padding: 0.75rem;
      }
    }

    @media (prefers-color-scheme: dark) {
      .task-header-card {
        background: #1e293b;
        border-color: #334155;
      }

      .task-title {
        color: #f1f5f9;
      }

      .info-card {
        background: #1e293b;
        border-color: #475569;
      }

      .info-value {
        color: #f1f5f9;
      }

      .task-description {
        background: #334155;
        color: #cbd5e1;
      }
    }

    /* Comments Tab Styling */
    .comments-container {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .comment-card {
      background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 0.75rem;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
      transition: all 0.2s ease;
    }

    .comment-card:hover {
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
      border-color: #cbd5e1;
    }

    .comment-header {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-bottom: 0.75rem;
      padding-bottom: 0.5rem;
      border-bottom: 1px solid #f1f5f9;
    }

    .comment-icon {
      color: #667eea;
      flex-shrink: 0;
    }

    .comment-title {
      font-size: 0.75rem;
      font-weight: 700;
      color: #334155;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin: 0;
    }

    .comment-count {
      display: inline-block;
      padding: 0.125rem 0.375rem;
      background: #667eea;
      color: white;
      border-radius: 10px;
      font-size: 0.65rem;
      margin-left: 0.375rem;
    }

    .comment-form {
      display: flex;
      flex-direction: column;
      gap: 0.625rem;
    }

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
      line-height: 1.5;
    }

    .comment-textarea:focus {
      outline: none;
      border-color: #667eea;
      box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
    }

    .comment-textarea::placeholder {
      color: #94a3b8;
    }

    .comment-submit-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.375rem;
      padding: 0.5rem 0.875rem;
      font-size: 0.75rem;
      font-weight: 600;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.2s ease;
      box-shadow: 0 2px 4px rgba(102, 126, 234, 0.3);
      align-self: flex-end;
    }

    .comment-submit-btn:hover:not(:disabled) {
      box-shadow: 0 4px 8px rgba(102, 126, 234, 0.4);
      transform: translateY(-1px);
    }

    .comment-submit-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .comments-list-card {
      background: linear-gradient(135deg, #fefefe 0%, #f9fafb 100%);
    }

    .comments-list {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      max-height: 400px;
      overflow-y: auto;
      padding-right: 0.25rem;
    }

    .comments-list::-webkit-scrollbar {
      width: 4px;
    }

    .comments-list::-webkit-scrollbar-track {
      background: #f1f5f9;
      border-radius: 2px;
    }

    .comments-list::-webkit-scrollbar-thumb {
      background: #cbd5e1;
      border-radius: 2px;
    }

    .comment-item {
      display: flex;
      gap: 0.625rem;
      padding: 0.625rem;
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      transition: all 0.2s ease;
    }

    .comment-item:hover {
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06);
      border-color: #cbd5e1;
      transform: translateX(2px);
    }

    .comment-avatar {
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border-radius: 50%;
      color: white;
      flex-shrink: 0;
    }

    .comment-content {
      flex: 1;
      min-width: 0;
    }

    .comment-meta {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-bottom: 0.375rem;
      flex-wrap: wrap;
    }

    .comment-author {
      font-size: 0.75rem;
      font-weight: 700;
      color: #334155;
    }

    .comment-date {
      font-size: 0.65rem;
      color: #94a3b8;
    }

    .comment-text {
      font-size: 0.75rem;
      color: #475569;
      line-height: 1.5;
      margin: 0;
      word-wrap: break-word;
    }

    /* System Comment Styling */
    .comment-system {
      background: linear-gradient(135deg, #fefce8 0%, #fef9c3 100%);
      border-color: #fde047;
    }

    .avatar-system {
      background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
    }

    .system-label {
      color: #92400e;
      font-style: italic;
    }

    .status-change-comment {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .status-change-header {
      display: flex;
      align-items: center;
      gap: 0.375rem;
      font-size: 0.7rem;
      font-weight: 700;
      color: #92400e;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .status-change-header svg {
      color: #f59e0b;
    }

    .status-change-flow {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.5rem;
      background: white;
      border-radius: 6px;
      border: 1px solid #fde047;
    }

    .status-from {
      padding: 0.25rem 0.5rem;
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #dc2626;
      border-radius: 4px;
      font-size: 0.7rem;
      font-weight: 700;
    }

    .status-to {
      padding: 0.25rem 0.5rem;
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      color: #16a34a;
      border-radius: 4px;
      font-size: 0.7rem;
      font-weight: 700;
    }

    .status-arrow {
      color: #f59e0b;
      flex-shrink: 0;
    }

    .status-comment-note {
      display: flex;
      gap: 0.375rem;
      padding: 0.375rem 0.5rem;
      background: white;
      border-radius: 4px;
      border-left: 3px solid #f59e0b;
      font-size: 0.7rem;
    }

    .note-label {
      font-weight: 700;
      color: #92400e;
    }

    .note-text {
      color: #78350f;
      flex: 1;
    }

    .status-by {
      display: flex;
      align-items: center;
      gap: 0.25rem;
      font-size: 0.65rem;
      color: #92400e;
      font-weight: 600;
      font-style: italic;
    }

    .no-comments {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 3rem 1rem;
      text-align: center;
    }

    .no-comments svg {
      color: #cbd5e1;
      margin-bottom: 1rem;
    }

    .no-comments-text {
      font-size: 0.875rem;
      font-weight: 600;
      color: #64748b;
      margin: 0 0 0.25rem 0;
    }

    .no-comments-subtext {
      font-size: 0.75rem;
      color: #94a3b8;
      margin: 0;
    }

    /* History Tab Styling */
    .history-container {
      display: flex;
      flex-direction: column;
    }

    .history-card {
      background: linear-gradient(135deg, #fefefe 0%, #f9fafb 100%);
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 0.75rem;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
      transition: all 0.2s ease;
    }

    .history-card:hover {
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
      border-color: #cbd5e1;
    }

    .history-header {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-bottom: 0.75rem;
      padding-bottom: 0.5rem;
      border-bottom: 1px solid #f1f5f9;
    }

    .history-icon {
      color: #667eea;
      flex-shrink: 0;
    }

    .history-title {
      font-size: 0.75rem;
      font-weight: 700;
      color: #334155;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin: 0;
    }

    .history-count {
      display: inline-block;
      padding: 0.125rem 0.375rem;
      background: #667eea;
      color: white;
      border-radius: 10px;
      font-size: 0.65rem;
      margin-left: 0.375rem;
    }

    .history-timeline {
      display: flex;
      flex-direction: column;
      gap: 0;
      max-height: 500px;
      overflow-y: auto;
      padding-right: 0.25rem;
    }

    .history-timeline::-webkit-scrollbar {
      width: 4px;
    }

    .history-timeline::-webkit-scrollbar-track {
      background: #f1f5f9;
      border-radius: 2px;
    }

    .history-timeline::-webkit-scrollbar-thumb {
      background: #cbd5e1;
      border-radius: 2px;
    }

    .timeline-item {
      display: flex;
      gap: 0.75rem;
      position: relative;
    }

    .timeline-marker {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding-top: 0.25rem;
      position: relative;
    }

    .timeline-dot {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border: 2px solid white;
      box-shadow: 0 0 0 1px #e2e8f0, 0 2px 4px rgba(0, 0, 0, 0.1);
      flex-shrink: 0;
      z-index: 1;
    }

    .timeline-line {
      width: 2px;
      flex: 1;
      background: linear-gradient(180deg, #cbd5e1 0%, #e2e8f0 50%, transparent 100%);
      margin-top: 0.25rem;
      min-height: 40px;
    }

    .timeline-marker-last .timeline-line {
      background: transparent;
    }

    .timeline-content {
      flex: 1;
      padding: 0.5rem 0.625rem;
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      margin-bottom: 0.75rem;
      transition: all 0.2s ease;
    }

    .timeline-content:hover {
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06);
      border-color: #cbd5e1;
      transform: translateX(2px);
    }

    .timeline-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.5rem;
      flex-wrap: wrap;
      gap: 0.375rem;
    }

    .timeline-field-badge {
      display: flex;
      align-items: center;
      gap: 0.25rem;
      padding: 0.2rem 0.5rem;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border-radius: 4px;
      font-size: 0.65rem;
      font-weight: 700;
      text-transform: capitalize;
      letter-spacing: 0.05em;
    }

    .timeline-field-badge svg {
      flex-shrink: 0;
    }

    .timeline-date {
      font-size: 0.65rem;
      color: #94a3b8;
      font-weight: 600;
    }

    .timeline-change {
      margin-bottom: 0.5rem;
    }

    .change-values {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      flex-wrap: wrap;
    }

    .old-value {
      padding: 0.2rem 0.5rem;
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #dc2626;
      border-radius: 4px;
      font-size: 0.7rem;
      font-weight: 700;
    }

    .new-value {
      padding: 0.2rem 0.5rem;
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      color: #16a34a;
      border-radius: 4px;
      font-size: 0.7rem;
      font-weight: 700;
    }

    .change-arrow {
      color: #94a3b8;
      flex-shrink: 0;
    }

    .timeline-user {
      display: flex;
      align-items: center;
      gap: 0.25rem;
      font-size: 0.7rem;
      color: #64748b;
      font-weight: 600;
    }

    .timeline-user svg {
      color: #94a3b8;
      flex-shrink: 0;
    }

    .no-history {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 3rem 1rem;
      text-align: center;
    }

    .no-history svg {
      color: #cbd5e1;
      margin-bottom: 1rem;
    }

    .no-history-text {
      font-size: 0.875rem;
      font-weight: 600;
      color: #64748b;
      margin: 0 0 0.25rem 0;
    }

    .no-history-subtext {
      font-size: 0.75rem;
      color: #94a3b8;
      margin: 0;
    }
  `]
})
export class TaskDetailComponent implements OnInit {
  private message = inject(NzMessageService);
  task: Task | null = null;
  taskHistory: any[] = [];
  newComment: string = '';
  activeTab: 'status' | 'review' | 'comments' | 'history' = 'status';
  loading: boolean = true;
  currentUserId: number = 0;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    public taskService: TaskService,
    private authService: AuthService
  ) {}

  ngOnInit() {
    const user = this.authService.getCurrentUser();
    this.currentUserId = user?.id || 0;

    this.route.params.subscribe(params => {
      const taskId = +params['id'];
      if (taskId) {
        this.loadTask(taskId);
      }
    });
  }

  loadTask(taskId: number) {
    this.loading = true;
    this.taskService.getById(taskId).subscribe(
      task => {
        this.task = task;
        this.loading = false;
        this.loadTaskHistory();
      },
      error => {
        console.error('Error loading task:', error);
        this.loading = false;
      }
    );
  }

  loadTaskHistory() {
    if (this.task) {
      this.taskService.getTaskHistory(this.task.id).subscribe(
        history => {
          this.taskHistory = history;
        },
        error => {
          console.error('Error loading task history:', error);
        }
      );
    }
  }

  onStatusUpdated(updatedTask: Task) {
    this.task = { ...this.task, ...updatedTask };
    this.loadTask(this.task.id);
  }

  onReviewSubmitted(review: any) {
    if (this.task) {
      this.loadTask(this.task.id);
    }
  }

  onReviewerAssigned(updatedTask: Task) {
    this.task = { ...this.task, ...updatedTask };
  }

  addComment() {
    if (!this.newComment.trim() || !this.task) return;

    this.taskService.addComment(this.task.id, this.newComment).subscribe(
      comment => {
        if (this.task) {
          this.task.comments = [...(this.task.comments || []), comment];
        }
        this.newComment = '';
      },
      error => {
        console.error('Error adding comment:', error);
        alert('Failed to add comment');
      }
    );
  }

  goBack() {
    this.router.navigate(['/tasks']);
  }

  formatDate(date: string): string {
    return new Date(date).toLocaleDateString();
  }

  getTimeSinceCreation(createdDate: string): string {
    if (!createdDate) return '';
    
    const created = new Date(createdDate);
    const now = new Date();
    const diffTime = now.getTime() - created.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
      if (diffHours === 0) {
        const diffMinutes = Math.floor(diffTime / (1000 * 60));
        return diffMinutes <= 1 ? 'Created just now' : `Created ${diffMinutes} minutes ago`;
      }
      return diffHours === 1 ? 'Created 1 hour ago' : `Created ${diffHours} hours ago`;
    } else if (diffDays === 1) {
      return 'Created yesterday';
    } else if (diffDays < 7) {
      return `Created ${diffDays} days ago`;
    } else if (diffDays < 30) {
      const weeks = Math.floor(diffDays / 7);
      return weeks === 1 ? 'Created 1 week ago' : `Created ${weeks} weeks ago`;
    } else if (diffDays < 365) {
      const months = Math.floor(diffDays / 30);
      return months === 1 ? 'Created 1 month ago' : `Created ${months} months ago`;
    } else {
      const years = Math.floor(diffDays / 365);
      return years === 1 ? 'Created 1 year ago' : `Created ${years} years ago`;
    }
  }

  getDaysRemaining(dueDate: string): string {
    if (!dueDate) return 'No due date';
    
    const today = new Date();
    const due = new Date(dueDate);
    const diffTime = due.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) {
      return `${Math.abs(diffDays)} days overdue`;
    } else if (diffDays === 0) {
      return 'Due today';
    } else if (diffDays === 1) {
      return 'Due tomorrow';
    } else {
      return `${diffDays} days remaining`;
    }
  }

  getRemainingHours(): number {
    if (!this.task) return 0;
    
    const estimated = this.task.estimatedHours || 0;
    const actual = this.task.actualHours || 0;
    const remaining = estimated - actual;
    
    return Math.max(0, remaining);
  }

  isStatusChangeComment(comment: TaskComment): boolean {
    return comment.commentText?.startsWith('Status changed:');
  }

  getStatusChangeDetails(comment: TaskComment): { from: string; to: string; note: string } {
    // Find the corresponding history entry for this comment
    const commentDate = new Date(comment.createdDate).getTime();
    
    // Find the closest history entry (within 1 second of comment)
    const historyEntry = this.taskHistory.find(h => {
      const historyDate = new Date(h.changedDate).getTime();
      return h.fieldChanged === 'status' && 
             Math.abs(historyDate - commentDate) < 1000 && // Within 1 second
             h.user?.id === comment.userId;
    });

    if (historyEntry) {
      // Extract note from comment text (remove "Status changed: " prefix)
      const note = comment.commentText.replace('Status changed: ', '').trim();
      
      return {
        from: historyEntry.oldValue || 'Unknown',
        to: historyEntry.newValue || 'Unknown',
        note: note
      };
    }

    // Fallback if no history entry found
    return {
      from: 'Unknown',
      to: 'Unknown',
      note: comment.commentText.replace('Status changed: ', '').trim()
    };
  }
}