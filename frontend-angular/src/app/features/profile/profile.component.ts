import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Store } from '@ngrx/store';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzSkeletonModule } from 'ng-zorro-antd/skeleton';
import { NzAvatarModule } from 'ng-zorro-antd/avatar';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzSpaceModule } from 'ng-zorro-antd/space';
import { NzToolTipModule } from 'ng-zorro-antd/tooltip';
import { AuthService } from '../../core/services/auth.service';
import { AppState } from '../../core/state';
import { profileUpdated } from '../../core/state/auth/auth.actions';
import { resizeImageToDataUrl } from '../../core/utils/image-resize';

/** Fields of GET auth/profile -> { user } on Server (auth.service getProfile select). */
interface ProfileUser {
  id: number;
  email: string;
  userName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  profilePicture?: string | null;
  emailVerified?: boolean;
  status?: string;
  createdDate?: string;
}

/**
 * Profile page, reconstructed from the production bundle (chunk-WV4QVB3H.js, ProfileComponent, built with ng-zorro).
 * Logic, texts and the request payload match the bundle; the method names are the bundle's own.
 */
@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzCardModule,
    NzAlertModule,
    NzSkeletonModule,
    NzAvatarModule,
    NzButtonModule,
    NzIconModule,
    NzFormModule,
    NzInputModule,
    NzTagModule,
    NzSpaceModule,
    NzToolTipModule
  ],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss'
})
export class ProfileComponent implements OnInit {
  private authService = inject(AuthService);
  private store = inject(Store<AppState>);

  loading = signal(true);
  error = signal('');
  profile = signal<ProfileUser | null>(null);
  editing = signal(false);
  submitLoading = signal(false);
  pictureDirty = signal(false);

  editFirstName = '';
  editLastName = '';
  editUserName = '';
  editProfilePicture = signal<string | null>(null);
  editProfilePictureFile: File | null = null;

  ngOnInit(): void {
    this.authService.getProfile().subscribe({
      next: (res) => {
        this.profile.set(res.user);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || err.message || 'Failed to load profile');
        this.loading.set(false);
      }
    });
  }

  displayName(): string {
    const p = this.profile();
    if (!p) {
      return '';
    }
    if (p.firstName || p.lastName) {
      return [p.firstName, p.lastName].filter(Boolean).join(' ').trim();
    }
    return p.userName || p.email || 'User';
  }

  editDisplayInitials(): string {
    const name = `${this.editFirstName} ${this.editLastName}`.trim();
    return name ? name.substring(0, 2).toUpperCase() : '?';
  }

  formattedDate(value?: string): string {
    return value ? new Date(value).toLocaleDateString(undefined, { dateStyle: 'medium' }) : '\u2014';
  }

  startEdit(): void {
    const p = this.profile();
    if (!p) {
      return;
    }
    this.editFirstName = p.firstName ?? '';
    this.editLastName = p.lastName ?? '';
    this.editUserName = p.userName ?? '';
    this.editProfilePicture.set(p.profilePicture ?? null);
    this.editProfilePictureFile = null;
    this.pictureDirty.set(false);
    this.error.set('');
    this.editing.set(true);
  }

  cancelEdit(): void {
    this.editing.set(false);
    this.error.set('');
  }

  onFileInputChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file || !file.type.startsWith('image/')) {
      return;
    }
    input.value = '';
    this.editProfilePictureFile = file;
    this.pictureDirty.set(true);
    resizeImageToDataUrl(file)
      .then((dataUrl) => {
        this.editProfilePicture.set(dataUrl);
      })
      .catch(() => {
        this.error.set('Failed to process image. Try a smaller photo.');
      });
  }

  removePicture(): void {
    this.editProfilePicture.set(null);
    this.editProfilePictureFile = null;
    this.pictureDirty.set(true);
  }

  saveProfile(): void {
    const firstName = this.editFirstName?.trim();
    const lastName = this.editLastName?.trim();
    if (!firstName || !lastName) {
      this.error.set('First name and last name are required.');
      return;
    }
    this.error.set('');
    this.submitLoading.set(true);

    // PUT auth/profile: the picture is sent only when it was changed or removed
    const payload: { firstName: string; lastName: string; userName?: string; profilePicture?: string | null } = {
      firstName,
      lastName,
      userName: this.editUserName?.trim() || undefined
    };
    if (this.pictureDirty()) {
      payload.profilePicture = this.editProfilePicture() || null;
    }

    this.authService.updateProfile(payload).subscribe({
      next: (res) => {
        this.profile.set(res.user);
        this.store.dispatch(profileUpdated({ user: res.user }));
        this.submitLoading.set(false);
        this.editing.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || err.message || 'Failed to update profile.');
        this.submitLoading.set(false);
      }
    });
  }
}
