import { Component, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { DropdownModule } from 'primeng/dropdown';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { AuthService } from '../../../core/services/auth.service';

interface TimezoneOption {
  label: string;
  value: string;
}

interface FormatOption {
  label: string;
  value: string;
}

@Component({
  selector: 'app-setup-preferences',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DropdownModule,
    ButtonModule,
    MessageModule
  ],
  templateUrl: './setup-preferences.component.html',
  styleUrl: './setup-preferences.component.scss'
})
export class SetupPreferencesComponent implements OnInit {
  timezone = 'UTC';
  timeFormat = '24h';
  dateFormat = 'YYYY-MM-DD';
  language = 'en';
  theme = 'light';

  loading = signal(false);
  error = signal('');

  timezoneOptions: TimezoneOption[] = [
    { label: 'UTC', value: 'UTC' },
    { label: 'America/New_York (EST)', value: 'America/New_York' },
    { label: 'America/Chicago (CST)', value: 'America/Chicago' },
    { label: 'America/Denver (MST)', value: 'America/Denver' },
    { label: 'America/Los_Angeles (PST)', value: 'America/Los_Angeles' },
    { label: 'Europe/London (GMT)', value: 'Europe/London' },
    { label: 'Europe/Paris (CET)', value: 'Europe/Paris' },
    { label: 'Asia/Dubai (GST)', value: 'Asia/Dubai' },
    { label: 'Asia/Kolkata (IST)', value: 'Asia/Kolkata' },
    { label: 'Asia/Tokyo (JST)', value: 'Asia/Tokyo' },
    { label: 'Australia/Sydney (AEDT)', value: 'Australia/Sydney' },
  ];

  timeFormatOptions: FormatOption[] = [
    { label: '24-hour (14:30)', value: '24h' },
    { label: '12-hour (2:30 PM)', value: '12h' },
  ];

  dateFormatOptions: FormatOption[] = [
    { label: 'YYYY-MM-DD (2024-01-15)', value: 'YYYY-MM-DD' },
    { label: 'DD/MM/YYYY (15/01/2024)', value: 'DD/MM/YYYY' },
    { label: 'MM/DD/YYYY (01/15/2024)', value: 'MM/DD/YYYY' },
    { label: 'DD-MM-YYYY (15-01-2024)', value: 'DD-MM-YYYY' },
  ];

  languageOptions: FormatOption[] = [
    { label: 'English', value: 'en' },
    { label: 'Spanish', value: 'es' },
    { label: 'French', value: 'fr' },
    { label: 'German', value: 'de' },
    { label: 'Hindi', value: 'hi' },
  ];

  themeOptions: FormatOption[] = [
    { label: 'Light', value: 'light' },
    { label: 'Dark', value: 'dark' },
    { label: 'Auto', value: 'auto' },
  ];

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Load existing preferences if any
    this.authService.getPreferences().subscribe({
      next: (prefs) => {
        if (prefs) {
          this.timezone = prefs.timezone || 'UTC';
          this.timeFormat = prefs.timeFormat || '24h';
          this.dateFormat = prefs.dateFormat || 'YYYY-MM-DD';
          this.language = prefs.language || 'en';
          this.theme = prefs.theme || 'light';
        }
      },
      error: () => {
        // Use defaults if error
      }
    });
  }

  onSubmit(): void {
    this.loading.set(true);
    this.error.set('');

    const preferencesData = {
      timezone: this.timezone,
      timeFormat: this.timeFormat,
      dateFormat: this.dateFormat,
      language: this.language,
      theme: this.theme,
    };

    this.authService.updatePreferences(preferencesData).subscribe({
      next: () => {
        // Navigate to dashboard
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to save preferences. Please try again.');
        this.loading.set(false);
      }
    });
  }
}

