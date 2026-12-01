# Mailtrap Setup - Quick Configuration

## ✅ Our Code Already Supports Mailtrap!

The email service is already built and ready. You just need to configure it.

## Step-by-Step Setup

### 1. Get Mailtrap Credentials

1. Go to [mailtrap.io](https://mailtrap.io) and sign up (free)
2. After login, you'll see your **Inbox**
3. Click on your inbox → **SMTP Settings** tab
4. Select **Nodemailer** from the dropdown
5. You'll see:
   - **Host**: `sandbox.smtp.mailtrap.io`
   - **Port**: `2525`
   - **Username**: (your unique username)
   - **Password**: (your unique password)

### 2. Add to `.env` File

Open `backend-prisma/.env` and add/update these lines:

```env
# Email Configuration - Mailtrap for Development
EMAIL_PROVIDER=smtp
EMAIL_HOST=sandbox.smtp.mailtrap.io
EMAIL_PORT=2525
EMAIL_SECURE=false
EMAIL_USER=your-mailtrap-username-here
EMAIL_PASSWORD=your-mailtrap-password-here
EMAIL_FROM="Your App Name" <test@example.com>
FRONTEND_URL=http://localhost:4200
```

**Important:** Replace:
- `your-mailtrap-username-here` → Your actual Mailtrap username
- `your-mailtrap-password-here` → Your actual Mailtrap password

### 3. Restart Server

```bash
# Stop current server (Ctrl+C)
npm run start:dev
```

### 4. Verify It Works

When server starts, you should see:
```
[EmailService] Email service initialized with SMTP
```

### 5. Test It!

1. Register a new user via your API or frontend
2. Go to your Mailtrap inbox dashboard
3. The OTP email should appear there immediately! 🎉

---

## What Happens?

1. **User registers** → OTP is generated
2. **Email service sends** → Email goes to Mailtrap (not real inbox)
3. **Mailtrap catches it** → Shows in your Mailtrap dashboard
4. **You view it** → Click on email in Mailtrap to see full HTML

---

## Current Default vs Mailtrap

**Current Default (if no .env config):**
- Uses Gmail SMTP (`smtp.gmail.com`)
- Sends real emails to Gmail inbox

**With Mailtrap (after adding to .env):**
- Uses Mailtrap SMTP (`sandbox.smtp.mailtrap.io`)
- Catches emails in Mailtrap dashboard
- No real emails sent

---

## Example `.env` File

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/ikey_task"

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=24h

# Server
PORT=3003
NODE_ENV=development
FRONTEND_URL=http://localhost:4200

# Email - Mailtrap Configuration
EMAIL_PROVIDER=smtp
EMAIL_HOST=sandbox.smtp.mailtrap.io
EMAIL_PORT=2525
EMAIL_SECURE=false
EMAIL_USER=abc123def456  # Your Mailtrap username
EMAIL_PASSWORD=xyz789uvw012  # Your Mailtrap password
EMAIL_FROM="Ikey Task App" <test@example.com>
```

---

## Troubleshooting

### ❌ "Connection refused"
- ✅ Double-check Mailtrap username and password
- ✅ Make sure you copied from **SMTP Settings** (not API settings)
- ✅ Verify port is `2525`

### ❌ "Authentication failed"
- ✅ Regenerate credentials in Mailtrap dashboard
- ✅ Make sure no extra spaces in username/password

### ❌ Email not showing in Mailtrap
- ✅ Check you're looking at the correct inbox
- ✅ Check server logs for errors
- ✅ Verify email was actually sent (check logs)

---

## Summary

✅ **Code is ready** - No code changes needed  
✅ **Just add Mailtrap credentials to `.env`**  
✅ **Restart server**  
✅ **Done!** Emails will go to Mailtrap dashboard

The setup is already flexible - you just need to configure which SMTP server to use!

