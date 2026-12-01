import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { NzMessageService } from 'ng-zorro-antd/message';
import { environment } from '../../../environments/environment';

export interface TaskAttachment {
  id: number;
  taskId: number;
  fileName: string;
  originalName: string;
  fileSize: number;
  mimeType: string;
  uploadedBy: number;
  uploadedDate: Date;
  uploader?: {
    id: number;
    userName: string;
    email: string;
  };
}

@Injectable({
  providedIn: 'root'
})
export class AttachmentService {
  private http = inject(HttpClient);
  private message = inject(NzMessageService);
  private apiUrl = `${environment.apiUrl}/tasks`;

  uploadAttachment(taskId: number, file: File): Observable<TaskAttachment> {
    const formData = new FormData();
    formData.append('file', file);

    // Use the new endpoint that allows assigned users to upload without permissions
    return this.http.post<TaskAttachment>(
      `${this.apiUrl}/${taskId}/attachments/upload`,
      formData
    );
  }

  getTaskAttachments(taskId: number): Observable<TaskAttachment[]> {
    return this.http.get<TaskAttachment[]>(
      `${this.apiUrl}/${taskId}/attachments`
    );
  }

  getAttachmentUrl(attachmentId: number): string {
    const token = localStorage.getItem('access_token');
    return `${this.apiUrl}/attachments/${attachmentId}/download?token=${token}`;
  }

  downloadAttachment(attachmentId: number, originalName: string): void {
    const url = `${this.apiUrl}/attachments/${attachmentId}/download`;
    
    // Use HttpClient with blob response type to benefit from auth interceptor
    this.http.get(url, { 
      responseType: 'blob',
      observe: 'response'
    }).subscribe({
      next: (response) => {
        const blob = response.body;
        if (!blob) {
          console.error('No blob received');
          this.message.error('Failed to download file. Please try again.');
          return;
        }

        // Create blob URL and trigger download
        const blobUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = originalName;
        link.style.display = 'none';
        
        document.body.appendChild(link);
        link.click();
        
        // Clean up
        setTimeout(() => {
          document.body.removeChild(link);
          window.URL.revokeObjectURL(blobUrl);
        }, 100);
      },
      error: (error) => {
        console.error('Error downloading file:', error);
        this.message.error('Failed to download file. Please try again.');
      }
    });
  }

  deleteAttachment(attachmentId: number): Observable<any> {
    return this.http.delete(
      `${this.apiUrl}/attachments/${attachmentId}`
    );
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  }

  getFileIcon(mimeType: string): string {
    if (mimeType.startsWith('image/')) return '🖼️';
    if (mimeType.startsWith('video/')) return '🎥';
    if (mimeType.startsWith('audio/')) return '🎵';
    if (mimeType.includes('pdf')) return '📄';
    if (mimeType.includes('word') || mimeType.includes('document')) return '📝';
    if (mimeType.includes('excel') || mimeType.includes('spreadsheet')) return '📊';
    if (mimeType.includes('powerpoint') || mimeType.includes('presentation')) return '📊';
    if (mimeType.includes('zip') || mimeType.includes('compressed')) return '🗜️';
    return '📎';
  }
}
