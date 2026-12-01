import { Component, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { FileUploadModule } from 'primeng/fileupload';
import { AuthService } from '../../../core/services/auth.service';
import { resizeImageToDataUrl } from '../../../core/utils/image-resize';

@Component({
  selector: 'app-setup-profile',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    InputTextModule,
    ButtonModule,
    MessageModule,
    FileUploadModule
  ],
  templateUrl: './setup-profile.component.html',
  styleUrl: './setup-profile.component.scss'
})
export class SetupProfileComponent implements OnInit {
  firstName = '';
  lastName = '';
  userName = '';
  profilePicture: string | null = null;
  profilePictureFile: File | null = null;
  loading = signal(false);
  error = signal('');
  uploading = signal(false);

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Load user data from localStorage (set after OTP verification)
    const userData = JSON.parse(localStorage.getItem('user_data') || '{}');
    if (userData.firstName) {
      this.firstName = userData.firstName;
    }
    if (userData.lastName) {
      this.lastName = userData.lastName;
    }
    if (userData.userName) {
      this.userName = userData.userName;
    }
    if (userData.profilePicture) {
      this.profilePicture = userData.profilePicture;
    }
  }

  onFileSelect(event: any): void {
    // Matches the production bundle (chunk-UEJRB5OX.js): image files only, resized to a small JPEG.
    const file: File | undefined = event.files?.[0];
    if (!file || !file.type.startsWith('image/')) {
      return;
    }
    this.profilePictureFile = file;
    this.error.set('');
    resizeImageToDataUrl(file)
      .then((dataUrl) => {
        this.profilePicture = dataUrl;
      })
      .catch(() => {
        this.error.set('Failed to process image. Try a smaller photo.');
      });
  }

  removePicture(): void {
    this.profilePicture = null;
    this.profilePictureFile = null;
  }

  onSubmit(): void {
    // firstName and lastName are already set from registration, only userName is required
    if (!this.userName || !this.userName.trim()) {
      this.error.set('Please enter a username');
      return;
    }

    this.loading.set(true);
    this.error.set('');

    // TODO: Upload profile picture if selected
    // For now, just use the data URL or null
    const profileData = {
      firstName: this.firstName.trim(), // Keep existing firstName
      lastName: this.lastName.trim(), // Keep existing lastName
      userName: this.userName.trim(),
      profilePicture: this.profilePicture || null
    };

    this.authService.updateProfile(profileData).subscribe({
      next: (response) => {
        // Update user data in localStorage
        const userData = JSON.parse(localStorage.getItem('user_data') || '{}');
        userData.firstName = response.user.firstName;
        userData.lastName = response.user.lastName;
        userData.userName = response.user.userName;
        userData.profilePicture = response.user.profilePicture;
        localStorage.setItem('user_data', JSON.stringify(userData));

        // Navigate to preferences setup
        this.router.navigate(['/auth/setup-preferences']);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to update profile. Please try again.');
        this.loading.set(false);
      }
    });
  }
}

