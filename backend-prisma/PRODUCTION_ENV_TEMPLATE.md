# Production VPS .env Configuration Template

Copy this template to your `.env` file on your VPS and replace all placeholder values.

```env
# ============================================
# PRODUCTION VPS ENVIRONMENT CONFIGURATION
# ============================================
# Replace all placeholder values with your actual production values
# Never commit this file to version control!

# ============================================
# DATABASE CONFIGURATION
# ============================================
# PostgreSQL Database Connection
# Format: postgresql://USERNAME:PASSWORD@HOST:PORT/DATABASE_NAME?schema=SCHEMA&connection_limit=10&pool_timeout=20
# URL encode special characters in password: @ = %40, # = %23, etc.
DATABASE_URL="postgresql://ikey:Postgres%40development25%23@mtapp.ikeypos.com:5432/ikey_task?schema=public&connection_limit=10&pool_timeout=20"

# ============================================
# SERVER CONFIGURATION
# ============================================
PORT=3003
NODE_ENV=production

# ============================================
# JWT CONFIGURATION
# ============================================
# IMPORTANT: Generate a strong, random secret (minimum 32 characters)
# Generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# DO NOT use the example below - generate your own!
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-min-32-characters-long-random-string
JWT_EXPIRES_IN=24h

# ============================================
# CORS CONFIGURATION
# ============================================
# REQUIRED in production - set to your frontend URL
# No trailing slash!
# If you have multiple frontend domains, separate with commas: https://app1.com,https://app2.com
CORS_ORIGIN=https://your-frontend-domain.com

# ============================================
# FRONTEND URL
# ============================================
# Used for OAuth redirects and email links
# Must match your actual frontend domain (no trailing slash)
FRONTEND_URL=https://your-frontend-domain.com

# ============================================
# GOOGLE OAUTH CONFIGURATION
# ============================================
# REQUIRED for "Continue with Google" to work
# Get these from: https://console.cloud.google.com/apis/credentials
# 
# IMPORTANT: 
# 1. Create OAuth 2.0 Client ID in Google Cloud Console
# 2. Add Authorized Redirect URI: https://your-backend-domain.com/api/auth/google/callback
# 3. Replace placeholders below with your actual values

GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret-here

# CRITICAL: Must be full absolute URL (not relative path)
# Replace 'your-backend-domain.com' with your actual VPS domain
# Must match EXACTLY what you added in Google Cloud Console
GOOGLE_CALLBACK_URL=https://your-backend-domain.com/api/auth/google/callback

# ============================================
# EMAIL CONFIGURATION
# ============================================
# Choose ONE email provider (Resend recommended for production)

# Option 1: Resend (Recommended for Production - Best Deliverability)
EMAIL_PROVIDER=resend
RESEND_API_KEY=re_your_resend_api_key_here
EMAIL_FROM="Ikey Task" <noreply@yourdomain.com>

# Option 2: SMTP (Alternative - Gmail, Hostinger, Brevo, etc.)
# Uncomment and configure if using SMTP instead of Resend
# EMAIL_PROVIDER=smtp
# EMAIL_HOST=smtp.gmail.com
# EMAIL_PORT=587
# EMAIL_SECURE=false
# EMAIL_USER=your-email@gmail.com
# EMAIL_PASSWORD=your-app-password-here
# EMAIL_FROM="Ikey Task" <your-email@gmail.com>

# ============================================
# AUTO-SEEDING CONFIGURATION
# ============================================
# Set to 'true' to automatically seed database on startup if needed
# This creates permissions, global Owner role, and global Admin role
# Recommended: true for production (ensures database is properly initialized)
AUTO_SEED_ON_STARTUP=true
```

## Quick Setup Checklist

### 1. Replace These Values:

- [ ] `JWT_SECRET` - Generate a new random secret (32+ characters)
- [ ] `CORS_ORIGIN` - Your frontend domain (e.g., `https://app.ikeypos.com`)
- [ ] `FRONTEND_URL` - Same as CORS_ORIGIN
- [ ] `GOOGLE_CLIENT_ID` - From Google Cloud Console
- [ ] `GOOGLE_CLIENT_SECRET` - From Google Cloud Console
- [ ] `GOOGLE_CALLBACK_URL` - Your backend domain + `/api/auth/google/callback`
- [ ] `RESEND_API_KEY` - From Resend.com (or configure SMTP instead)
- [ ] `EMAIL_FROM` - Your verified email address

### 2. Google OAuth Setup:

1. Go to [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
2. Create OAuth 2.0 Client ID (or use existing)
3. Add Authorized Redirect URI:
   ```
   https://your-backend-domain.com/api/auth/google/callback
   ```
4. Copy Client ID and Secret to `.env` file

### 3. After Configuration:

1. Save the `.env` file
2. **Restart your backend server** (PM2, systemd, or Hostinger panel)
3. Check logs to verify Google OAuth is configured
4. Test "Continue with Google" button

## Example with Real Values:

```env
DATABASE_URL="postgresql://ikey:Postgres%40development25%23@mtapp.ikeypos.com:5432/ikey_task?schema=public&connection_limit=10&pool_timeout=20"
PORT=3003
NODE_ENV=production
JWT_SECRET=a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6
JWT_EXPIRES_IN=24h
CORS_ORIGIN=https://app.ikeypos.com
FRONTEND_URL=https://app.ikeypos.com
GOOGLE_CLIENT_ID=123456789-abcdefghijklmnop.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-abcdefghijklmnopqrstuvwxyz
GOOGLE_CALLBACK_URL=https://api.ikeypos.com/api/auth/google/callback
EMAIL_PROVIDER=resend
RESEND_API_KEY=re_AbCdEfGhIjKlMnOpQrStUvWxYz
EMAIL_FROM="Ikey Task" <noreply@ikeypos.com>
AUTO_SEED_ON_STARTUP=true
```

## Important Notes:

1. **All URLs must use HTTPS** in production (not HTTP)
2. **No trailing slashes** in URLs
3. **Google callback URL must match exactly** what's in Google Console
4. **Restart server** after changing `.env` file
5. **Never commit `.env`** to Git


