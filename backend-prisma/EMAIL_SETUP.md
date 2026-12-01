# Email Service Setup Guide

This application uses a flexible email service that supports multiple providers. You can switch between providers by simply changing environment variables - no code changes needed!

## Quick Start

### Development Options

#### Option 1: Mailtrap (Recommended for Development - Best Testing Experience) ⭐

**Why Mailtrap?**
- ✅ Catches ALL emails (no real emails sent)
- ✅ Beautiful web UI to view emails
- ✅ Test email templates easily
- ✅ No risk of sending test emails to real users
- ✅ Free tier: 500 emails/month
- ✅ Perfect for team development

1. **Sign up** at [mailtrap.io](https://mailtrap.io) (free)
2. **Create an inbox** in your Mailtrap dashboard
3. **Get SMTP credentials** from the inbox settings
4. **Add to your `.env` file**:
```env
EMAIL_PROVIDER=smtp
EMAIL_HOST=sandbox.smtp.mailtrap.io
EMAIL_PORT=2525
EMAIL_SECURE=false
EMAIL_USER=your-mailtrap-username
EMAIL_PASSWORD=your-mailtrap-password
EMAIL_FROM="Your App Name" <test@example.com>
```

**View emails**: Go to your Mailtrap inbox dashboard - all emails appear there instantly!

#### Option 2: Gmail (Alternative for Development)

1. **Enable 2-Step Verification** on your Gmail account
2. **Generate an App Password**:
   - Go to Google Account → Security → 2-Step Verification → App passwords
   - Create a new app password for "Mail"
   - Copy the 16-character password

3. **Add to your `.env` file**:
```env
EMAIL_PROVIDER=smtp
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-16-char-app-password
EMAIL_FROM="Your App Name" <your-email@gmail.com>
```

**Note**: Gmail sends real emails. Use Mailtrap if you want to avoid sending test emails.

### Production Options

#### Option 1: Resend (Recommended - Best Deliverability)

1. Sign up at [resend.com](https://resend.com)
2. Get your API key from the dashboard
3. Verify your domain (optional but recommended)

```env
EMAIL_PROVIDER=resend
RESEND_API_KEY=re_your_api_key_here
EMAIL_FROM="Your App Name" <noreply@yourdomain.com>
```

#### Option 2: Hostinger SMTP

```env
EMAIL_PROVIDER=smtp
EMAIL_HOST=smtp.hostinger.com
EMAIL_PORT=465
EMAIL_SECURE=true
EMAIL_USER=noreply@yourdomain.com
EMAIL_PASSWORD=your-email-password
EMAIL_FROM="Your App Name" <noreply@yourdomain.com>
```

#### Option 3: Brevo (Sendinblue)

```env
EMAIL_PROVIDER=smtp
EMAIL_HOST=smtp-relay.brevo.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your-brevo-email@example.com
EMAIL_PASSWORD=your-brevo-smtp-key
EMAIL_FROM="Your App Name" <noreply@yourdomain.com>
```

## Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `EMAIL_PROVIDER` | Provider type: `smtp` or `resend` | No | `smtp` |
| `EMAIL_HOST` | SMTP server hostname | Yes (for SMTP) | `smtp.gmail.com` |
| `EMAIL_PORT` | SMTP server port | Yes (for SMTP) | `587` |
| `EMAIL_SECURE` | Use TLS/SSL | No | `false` |
| `EMAIL_USER` | SMTP username/email | Yes (for SMTP) | - |
| `EMAIL_PASSWORD` | SMTP password/app password | Yes (for SMTP) | - |
| `RESEND_API_KEY` | Resend API key | Yes (for Resend) | - |
| `EMAIL_FROM` | Sender email address | Yes | - |
| `FRONTEND_URL` | Frontend URL for invitation links | No | `http://localhost:4200` |

## Recommended Setup by Environment

### Development
```env
# Use Mailtrap - catches all emails, shows in web UI
EMAIL_PROVIDER=smtp
EMAIL_HOST=sandbox.smtp.mailtrap.io
EMAIL_PORT=2525
EMAIL_SECURE=false
EMAIL_USER=your-mailtrap-username
EMAIL_PASSWORD=your-mailtrap-password
EMAIL_FROM="Your App" <test@example.com>
```

### Production
```env
# Use Resend - best deliverability, professional
EMAIL_PROVIDER=resend
RESEND_API_KEY=re_your_api_key
EMAIL_FROM="Your App" <noreply@yourdomain.com>
```

**Switching**: Just change `.env` and restart - no code changes needed!

## Testing

### Test Email Sending

The email service is automatically used when:
- User registers (OTP sent)
- User requests OTP resend
- Workspace invitation is sent

### Development Mode

In development mode (`NODE_ENV=development`), the OTP code is also returned in the API response for testing purposes. This is automatically disabled in production.

## Troubleshooting

### Mailtrap Issues

- **"Connection refused"**: Check your Mailtrap credentials in the dashboard
- **"Emails not showing"**: Make sure you're looking at the correct inbox
- **"Free tier limit"**: Mailtrap free tier allows 500 emails/month

### Gmail Issues

- **"Less secure app" error**: Use App Passwords instead of your regular password
- **"Authentication failed"**: Make sure 2-Step Verification is enabled
- **"Connection timeout"**: Check firewall/network settings

### Resend Issues

- **"Invalid API key"**: Verify your API key in Resend dashboard
- **"Domain not verified"**: Use `onboarding@resend.dev` for testing, or verify your domain

### General Issues

- Check logs for detailed error messages
- Verify all environment variables are set correctly
- Test SMTP connection using a tool like `telnet` or `openssl`

## Code Usage

The email service is already integrated. You don't need to change any code - just update environment variables!

```typescript
// Already implemented in:
// - AuthService.register() - sends OTP
// - AuthService.resendOTP() - resends OTP
// - WorkspaceInvitationService.createInvitation() - sends invitation
```

## Switching Providers

To switch from Gmail to Resend (or vice versa):

1. Update `EMAIL_PROVIDER` in `.env`
2. Add/update provider-specific variables
3. Restart the server
4. Done! No code changes needed.

