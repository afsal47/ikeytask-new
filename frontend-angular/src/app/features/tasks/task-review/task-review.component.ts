import { Component, Input, Output, EventEmitter, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NzMessageModule, NzMessageService } from 'ng-zorro-antd/message';
import { Task, TaskReview, CreateReviewDto, TaskService } from '../../../core/services/task.service';
import { UserService, User } from '../../../core/services/user.service';

@Component({
  selector: 'app-task-review',
  standalone: true,
  imports: [CommonModule, FormsModule, NzMessageModule],
  providers: [NzMessageService],
  template: `
    <div class="task-review-container">
      <!-- Info Message for Non-Review Status -->
      <div class="info-message" *ngIf="task.status !== 'In Progress' && task.status !== 'Done'">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="16" x2="12" y2="12"/>
          <line x1="12" y1="8" x2="12.01" y2="8"/>
        </svg>
        <div class="info-content">
          <!-- Wording from the production bundle (chunk-QWS5DOZE.js) -->
          <strong>Task is not ready for review</strong>
          <p>Change the task status to "In Progress" or "Done" in the Status Management tab to assign a reviewer and submit reviews.</p>
        </div>
      </div>

      <!-- Review Status Card -->
      <div class="review-card" *ngIf="task.reviewStatus">
        <div class="card-header">
          <svg class="header-icon" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
            <path d="M22 4L12 14.01l-3-3"/>
          </svg>
          <h4 class="card-title">Current Review Status</h4>
        </div>
        <div class="status-content">
          <span 
            class="status-badge"
            [class.status-approved]="task.reviewStatus === 'Approved'"
            [class.status-rejected]="task.reviewStatus === 'Rejected'"
            [class.status-changes]="task.reviewStatus === 'Changes Requested'"
            [class.status-pending]="task.reviewStatus === 'Pending'">
            {{ task.reviewStatus }}
          </span>
          <span class="reviewer-name" *ngIf="task.reviewer">
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
            </svg>
            {{ task.reviewer.userName }}
          </span>
        </div>
      </div>

      <!-- Assign Reviewer Card -->
      <div class="review-card" *ngIf="canAssignReviewer">
        <div class="card-header">
          <svg class="header-icon" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
            <circle cx="8.5" cy="7" r="4"/>
            <line x1="20" y1="8" x2="20" y2="14"/>
            <line x1="23" y1="11" x2="17" y2="11"/>
          </svg>
          <h4 class="card-title">Assign Reviewer</h4>
        </div>
        <div class="assign-content">
          <select 
            [(ngModel)]="selectedReviewerId"
            class="reviewer-select"
            [disabled]="availableReviewers.length === 0">
            <option value="">{{ availableReviewers.length === 0 ? 'No reviewers available' : 'Select a reviewer...' }}</option>
            <option *ngFor="let user of availableReviewers" [value]="user.id">
              {{ user.userName }} ({{ user.role?.name || 'No Role' }})
            </option>
          </select>
          <button
            (click)="assignReviewer()"
            [disabled]="!selectedReviewerId || availableReviewers.length === 0"
            class="btn-assign">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M20 6L9 17l-5-5"/>
            </svg>
            Assign
          </button>
        </div>
        <div *ngIf="availableReviewers.length === 0" class="no-reviewers-message">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="16" x2="12" y2="12"/>
            <line x1="12" y1="8" x2="12.01" y2="8"/>
          </svg>
          <span>No active users available as reviewers. Please create users in the Users page or check that users are Active.</span>
        </div>
      </div>

      <!-- Submit Review Card -->
      <div class="review-card" *ngIf="canCreateReview">
        <div class="card-header">
          <svg class="header-icon" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
          <h4 class="card-title">Submit Review</h4>
        </div>
        
        <!-- Decision Buttons -->
        <div class="decision-grid">
          <button
            (click)="reviewData.reviewStatus = 'Approved'"
            class="decision-btn"
            [class.decision-selected]="reviewData.reviewStatus === 'Approved'"
            [class.decision-approved]="reviewData.reviewStatus === 'Approved'">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M20 6L9 17l-5-5"/>
            </svg>
            <span>Approve</span>
          </button>
          <button
            (click)="reviewData.reviewStatus = 'Changes Requested'"
            class="decision-btn"
            [class.decision-selected]="reviewData.reviewStatus === 'Changes Requested'"
            [class.decision-changes]="reviewData.reviewStatus === 'Changes Requested'">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/>
              <path d="M21 3v5h-5"/>
            </svg>
            <span>Request Changes</span>
          </button>
          <button
            (click)="reviewData.reviewStatus = 'Rejected'"
            class="decision-btn"
            [class.decision-selected]="reviewData.reviewStatus === 'Rejected'"
            [class.decision-rejected]="reviewData.reviewStatus === 'Rejected'">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
            <span>Reject</span>
          </button>
        </div>

        <!-- Rating Grid -->
        <div class="rating-grid">
          <div class="rating-row">
            <span class="rating-label">Code Quality</span>
            <div class="star-group">
              <button
                *ngFor="let star of [1,2,3,4,5]"
                (click)="reviewData.codeQuality = star"
                class="star-btn"
                [class.star-filled]="(reviewData.codeQuality || 0) >= star">
                ★
              </button>
            </div>
          </div>
          <div class="rating-row">
            <span class="rating-label">Functionality</span>
            <div class="star-group">
              <button
                *ngFor="let star of [1,2,3,4,5]"
                (click)="reviewData.functionality = star"
                class="star-btn"
                [class.star-filled]="(reviewData.functionality || 0) >= star">
                ★
              </button>
            </div>
          </div>
          <div class="rating-row">
            <span class="rating-label">Standards</span>
            <div class="star-group">
              <button
                *ngFor="let star of [1,2,3,4,5]"
                (click)="reviewData.standards = star"
                class="star-btn"
                [class.star-filled]="(reviewData.standards || 0) >= star">
                ★
              </button>
            </div>
          </div>
          <div class="rating-row">
            <span class="rating-label">Documentation</span>
            <div class="star-group">
              <button
                *ngFor="let star of [1,2,3,4,5]"
                (click)="reviewData.documentation = star"
                class="star-btn"
                [class.star-filled]="(reviewData.documentation || 0) >= star">
                ★
              </button>
            </div>
          </div>
        </div>

        <!-- Review Notes -->
        <textarea
          [(ngModel)]="reviewData.reviewNotes"
          rows="2"
          class="review-textarea"
          placeholder="Provide detailed feedback and recommendations...">
        </textarea>

        <!-- Submit Button -->
        <button
          (click)="submitReview()"
          [disabled]="!reviewData.reviewStatus"
          class="btn-submit">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M22 2L11 13"/>
            <path d="M22 2l-7 20-4-9-9-4 20-7z"/>
          </svg>
          Submit Review
        </button>
      </div>

      <!-- Review History Card -->
      <div class="review-card history-card" *ngIf="reviews.length > 0">
        <div class="card-header">
          <svg class="header-icon" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
            <path d="M3 3v5h5"/>
            <path d="M12 7v5l4 2"/>
          </svg>
          <h4 class="card-title">Review History</h4>
        </div>
        <div class="history-list">
          <div *ngFor="let review of reviews" class="history-item">
            <div class="history-header">
              <span 
                class="history-badge"
                [class.status-approved]="review.reviewStatus === 'Approved'"
                [class.status-rejected]="review.reviewStatus === 'Rejected'"
                [class.status-changes]="review.reviewStatus === 'Changes Requested'">
                {{ review.reviewStatus }}
              </span>
              <span class="history-meta">
                <span class="history-reviewer">{{ review.reviewer?.userName }}</span>
                <span class="history-date">{{ formatDate(review.createdDate) }}</span>
              </span>
            </div>
            
            <!-- Ratings -->
            <div class="history-ratings" *ngIf="hasRatings(review)">
              <span *ngIf="review.codeQuality" class="rating-chip">
                Code: {{ getStars(review.codeQuality) }}
              </span>
              <span *ngIf="review.functionality" class="rating-chip">
                Func: {{ getStars(review.functionality) }}
              </span>
              <span *ngIf="review.standards" class="rating-chip">
                Standards: {{ getStars(review.standards) }}
              </span>
              <span *ngIf="review.documentation" class="rating-chip">
                Docs: {{ getStars(review.documentation) }}
              </span>
            </div>
            
            <!-- Notes -->
            <div class="history-notes" *ngIf="review.reviewNotes">
              {{ review.reviewNotes }}
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .task-review-container {
      padding: 0.75rem;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    /* Info Message */
    .info-message {
      display: flex;
      align-items: flex-start;
      gap: 0.75rem;
      padding: 0.875rem;
      background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
      border: 1px solid #fbbf24;
      border-radius: 8px;
      box-shadow: 0 2px 6px rgba(251, 191, 36, 0.2);
    }

    .info-message svg {
      color: #d97706;
      flex-shrink: 0;
      margin-top: 0.125rem;
    }

    .info-content {
      flex: 1;
    }

    .info-content strong {
      display: block;
      font-size: 0.8rem;
      font-weight: 700;
      color: #92400e;
      margin-bottom: 0.25rem;
      text-transform: uppercase;
      letter-spacing: 0.025em;
    }

    .info-content p {
      font-size: 0.75rem;
      color: #78350f;
      line-height: 1.5;
      margin: 0;
    }

    /* Review Card Styling */
    .review-card {
      background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 0.75rem;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
      transition: all 0.2s ease;
    }

    .review-card:hover {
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

    /* Status Content */
    .status-content {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      flex-wrap: wrap;
    }

    .status-badge {
      padding: 0.25rem 0.625rem;
      border-radius: 6px;
      font-size: 0.7rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .status-approved {
      background: #10b981;
      color: white;
    }

    .status-rejected {
      background: #ef4444;
      color: white;
    }

    .status-changes {
      background: #f59e0b;
      color: white;
    }

    .status-pending {
      background: #94a3b8;
      color: white;
    }

    .reviewer-name {
      display: flex;
      align-items: center;
      gap: 0.25rem;
      font-size: 0.7rem;
      color: #64748b;
      font-weight: 600;
    }

    .reviewer-name svg {
      color: #94a3b8;
    }

    /* Assign Content */
    .assign-content {
      display: flex;
      gap: 0.5rem;
    }

    .reviewer-select {
      flex: 1;
      padding: 0.5rem;
      font-size: 0.75rem;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      background: white;
      color: #334155;
      transition: all 0.2s ease;
    }

    .reviewer-select:focus {
      outline: none;
      border-color: #667eea;
      box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
    }

    .btn-assign {
      display: flex;
      align-items: center;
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
    }

    .btn-assign:hover:not(:disabled) {
      box-shadow: 0 4px 8px rgba(102, 126, 234, 0.4);
      transform: translateY(-1px);
    }

    .btn-assign:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    /* No Reviewers Message */
    .no-reviewers-message {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.625rem;
      background: #fef2f2;
      border: 1px solid #fecaca;
      border-radius: 6px;
      margin-top: 0.5rem;
      font-size: 0.7rem;
      color: #991b1b;
      line-height: 1.4;
    }

    .no-reviewers-message svg {
      color: #dc2626;
      flex-shrink: 0;
    }

    /* Decision Grid */
    .decision-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 0.5rem;
      margin-bottom: 0.75rem;
    }

    .decision-btn {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.375rem;
      padding: 0.625rem 0.5rem;
      background: white;
      border: 1.5px solid #e2e8f0;
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.2s ease;
      font-size: 0.7rem;
      font-weight: 600;
      color: #64748b;
    }

    .decision-btn:hover {
      background: #f8fafc;
      transform: translateY(-1px);
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
    }

    .decision-btn.decision-selected {
      border-width: 2px;
    }

    .decision-btn.decision-approved.decision-selected {
      background: #10b981;
      border-color: #10b981;
      color: white;
    }

    .decision-btn.decision-changes.decision-selected {
      background: #f59e0b;
      border-color: #f59e0b;
      color: white;
    }

    .decision-btn.decision-rejected.decision-selected {
      background: #ef4444;
      border-color: #ef4444;
      color: white;
    }

    /* Rating Grid */
    .rating-grid {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      margin-bottom: 0.75rem;
    }

    .rating-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.5rem;
      background: #f8fafc;
      border-radius: 6px;
    }

    .rating-label {
      font-size: 0.7rem;
      font-weight: 600;
      color: #475569;
    }

    .star-group {
      display: flex;
      gap: 0.125rem;
    }

    .star-btn {
      font-size: 1.25rem;
      color: #e2e8f0;
      background: none;
      border: none;
      cursor: pointer;
      transition: all 0.2s ease;
      padding: 0;
      line-height: 1;
    }

    .star-btn.star-filled {
      color: #fbbf24;
    }

    .star-btn:hover {
      transform: scale(1.15);
    }

    /* Review Textarea */
    .review-textarea {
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
      margin-bottom: 0.75rem;
    }

    .review-textarea:focus {
      outline: none;
      border-color: #667eea;
      box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
    }

    .review-textarea::placeholder {
      color: #94a3b8;
    }

    /* Submit Button */
    .btn-submit {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.375rem;
      width: 100%;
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
    }

    .btn-submit:hover:not(:disabled) {
      box-shadow: 0 4px 8px rgba(102, 126, 234, 0.4);
      transform: translateY(-1px);
    }

    .btn-submit:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    /* History Card */
    .history-card {
      background: linear-gradient(135deg, #fefefe 0%, #f9fafb 100%);
    }

    .history-list {
      display: flex;
      flex-direction: column;
      gap: 0.625rem;
      max-height: 300px;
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
      padding: 0.625rem;
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      transition: all 0.2s ease;
    }

    .history-item:hover {
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06);
      border-color: #cbd5e1;
    }

    .history-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.5rem;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .history-badge {
      padding: 0.2rem 0.5rem;
      border-radius: 4px;
      font-size: 0.65rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .history-meta {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 0.7rem;
    }

    .history-reviewer {
      font-weight: 600;
      color: #475569;
    }

    .history-date {
      color: #94a3b8;
    }

    .history-ratings {
      display: flex;
      flex-wrap: wrap;
      gap: 0.375rem;
      margin-bottom: 0.5rem;
    }

    .rating-chip {
      padding: 0.125rem 0.375rem;
      background: #f1f5f9;
      border: 1px solid #e2e8f0;
      border-radius: 4px;
      font-size: 0.65rem;
      font-weight: 600;
      color: #64748b;
    }

    .history-notes {
      font-size: 0.7rem;
      color: #475569;
      line-height: 1.5;
    }

    /* Responsive */
    @media (max-width: 768px) {
      .decision-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class TaskReviewComponent implements OnInit {
  private message = inject(NzMessageService);
  @Input() task!: Task;
  @Input() currentUserId!: number;
  @Output() reviewSubmitted = new EventEmitter<TaskReview>();
  @Output() reviewerAssigned = new EventEmitter<Task>();

  reviews: TaskReview[] = [];
  availableReviewers: User[] = [];
  selectedReviewerId: string = '';
  
  reviewData: CreateReviewDto = {
    reviewStatus: null as any,
    reviewNotes: '',
    codeQuality: 0,
    functionality: 0,
    standards: 0,
    documentation: 0
  };

  get canAssignReviewer(): boolean {
    return (this.task.status === 'In Progress' || this.task.status === 'Done') && !this.task.reviewerId;
  }

  get canCreateReview(): boolean {
    return (this.task.status === 'In Progress' || this.task.status === 'Done') &&
           this.task.reviewerId === this.currentUserId;
  }

  constructor(
    private taskService: TaskService,
    private userService: UserService
  ) {}

  ngOnInit() {
    this.loadReviews();
    // Always load available reviewers so they're ready when needed
    this.loadAvailableReviewers();
  }

  loadReviews() {
    if (this.task.id) {
      this.taskService.getReviews(this.task.id).subscribe(
        reviews => {
          this.reviews = reviews;
        },
        error => {
          console.error('Error loading reviews:', error);
        }
      );
    }
  }

  loadAvailableReviewers() {
    this.userService.getAllUsers().subscribe(
      (users: User[]) => {
        console.log('All users loaded:', users); // Debug log
        
        // Filter out the task assignee to avoid self-review
        // Include Admin role as well
        this.availableReviewers = users.filter((u: User) => {
          const isNotAssignee = u.id !== this.task.assignedTo;
          const roleName = u.role?.name || '';
          const hasValidRole = roleName === 'Team Lead' || 
                              roleName === 'Manager' || 
                              roleName === 'Developer' ||
                              roleName === 'Admin';
          const isActive = u.status === 'Active';
          
          console.log(`User ${u.userName}: isNotAssignee=${isNotAssignee}, hasValidRole=${hasValidRole}, isActive=${isActive}`);
          
          return isNotAssignee && hasValidRole && isActive;
        });
        
        console.log('Available reviewers after filter:', this.availableReviewers); // Debug log
      },
      (error: any) => {
        console.error('Error loading reviewers:', error);
        this.message.error('Failed to load reviewers. Please check console for details.');
      }
    );
  }

  assignReviewer() {
    if (!this.selectedReviewerId) return;

    this.taskService.assignReviewer(this.task.id, +this.selectedReviewerId).subscribe(
      updatedTask => {
        this.reviewerAssigned.emit(updatedTask);
        this.selectedReviewerId = '';
      },
      error => {
        console.error('Error assigning reviewer:', error);
        this.message.error('Failed to assign reviewer: ' + (error.error?.message || 'Unknown error'));
      }
    );
  }

  submitReview() {
    if (!this.reviewData.reviewStatus) {
      this.message.warning('Please select a review decision');
      return;
    }

    this.taskService.createReview(this.task.id, this.reviewData).subscribe(
      review => {
        this.reviewSubmitted.emit(review);
        this.resetReviewForm();
        this.loadReviews();
      },
      error => {
        console.error('Error submitting review:', error);
        this.message.error('Failed to submit review: ' + (error.error?.message || 'Unknown error'));
      }
    );
  }

  resetReviewForm() {
    this.reviewData = {
      reviewStatus: null as any,
      reviewNotes: '',
      codeQuality: 0,
      functionality: 0,
      standards: 0,
      documentation: 0
    };
  }

  hasRatings(review: TaskReview): boolean {
    return !!(review.codeQuality || review.functionality || review.standards || review.documentation);
  }

  getStars(rating: number): string {
    return '★'.repeat(rating) + '☆'.repeat(5 - rating);
  }

  formatDate(date: string): string {
    return new Date(date).toLocaleDateString();
  }
}