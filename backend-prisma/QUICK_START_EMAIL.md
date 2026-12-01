# Quick Start: Email Setup for Development

Follow these steps to get email sending working in development.

## Option 1: Mailtrap (Recommended - Easiest) ⭐

### Step 1: Create Mailtrap Account
1. Go to [mailtrap.io](https://mailtrap.io)
2. Sign up for free account (no credit card needed)
3. Verify your email

### Step 2: Get SMTP Credentials
1. After login, you'll see your **Inbox**
2. Click on your inbox name
3. Go to **SMTP Settings** tab
4. Select **Nodemailer** from the dropdown
5. Copy these values:
   - **Host**: `sandbox.smtp.mailtrap.io`
   - **Port**: `2525`
   - **Username**: (shown in the settings)
   - **Password**: (shown in the settings)

### Step 3: Add to Your `.env` File
Open `backend-prisma/.env` and add these lines:

```env
# Email Configuration for Development (Mailtrap)
EMAIL_PROVIDER=smtp
EMAIL_HOST=sandbox.smtp.mailtrap.io
EMAIL_PORT=2525
EMAIL_SECURE=false
EMAIL_USER=your-mailtrap-username-here
EMAIL_PASSWORD=your-mailtrap-password-here
EMAIL_FROM="Your App Name" <test@example.com>
FRONTEND_URL=http://localhost:4200
```

**Replace:**
- `your-mailtrap-username-here` with your actual Mailtrap username
- `your-mailtrap-password-here` with your actual Mailtrap password

### Step 4: Restart Your Server
```bash
# Stop your current server (Ctrl+C)
# Then restart:
npm run start:dev
```

### Step 5: Test It!
1. Register a new user via your frontend or API
2. Go to your Mailtrap inbox dashboard
3. You should see the OTP email appear there instantly! 🎉

---

## Option 2: Gmail (Alternative)

### Step 1: Enable 2-Step Verification
1. Go to [Google Account Security](https://myaccount.google.com/security)
2. Enable **2-Step Verification** if not already enabled

### Step 2: Generate App Password
1. Still in Security settings, find **App passwords**
2. Select **Mail** as the app
3. Select **Other (Custom name)** as device
4. Enter name: "Ikey Task App"
5. Click **Generate**
6. **Copy the 16-character password** (you'll only see it once!)

### Step 3: Add to Your `.env` File
```env
# Email Configuration for Development (Gmail)
EMAIL_PROVIDER=smtp
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-16-char-app-password
EMAIL_FROM="Your App Name" <your-email@gmail.com>
FRONTEND_URL=http://localhost:4200
```

**Replace:**
- `your-email@gmail.com` with your Gmail address
- `your-16-char-app-password` with the app password you just generated

### Step 4: Restart Your Server
```bash
npm run start:dev
```

### Step 5: Test It!
1. Register a new user
2. Check your Gmail inbox (and spam folder)
3. You should receive the OTP email! 📧

---

## Verify It's Working

### Check Server Logs
When you register a user, you should see:
```
[EmailService] Email service initialized with SMTP
[EmailService] OTP email sent successfully to user@example.com
```

### Test Registration Endpoint
```bash
POST http://localhost:3003/api/auth/register
Content-Type: application/json

{
  "email": "test@example.com",
  "firstName": "Test",
  "lastName": "User",
  "password": "password123"
}
```

**Expected Response:**
```json
{
  "message": "Registration successful. Please check your email for verification code.",
  "email": "test@example.com",
  "userId": 1,
  "otp": "1234"  // Only in development mode
}
```

### Check Email Delivery

**If using Mailtrap:**
- Go to your Mailtrap inbox
- You should see the email appear immediately
- Click on it to view the full HTML email

**If using Gmail:**
- Check your inbox
- Check spam folder if not in inbox
- Email should arrive within seconds

---

## Troubleshooting

### ❌ "Connection refused" or "Connection timeout"

**For Mailtrap:**
- ✅ Double-check your username and password
- ✅ Make sure you copied from the **SMTP Settings** tab (not API)
- ✅ Verify you're using port `2525` (not 587)

**For Gmail:**
- ✅ Make sure you're using the **App Password** (not your regular password)
- ✅ Verify 2-Step Verification is enabled
- ✅ Check firewall/network settings

### ❌ "Authentication failed"

**For Mailtrap:**
- ✅ Regenerate credentials in Mailtrap dashboard
- ✅ Make sure there are no extra spaces in username/password

**For Gmail:**
- ✅ Generate a new App Password
- ✅ Make sure you copied all 16 characters correctly
- ✅ Try removing spaces if you pasted with spaces

### ❌ "Email not received"

**For Mailtrap:**
- ✅ Check the correct inbox in Mailtrap dashboard
- ✅ Check spam folder in Mailtrap
- ✅ Verify email was actually sent (check server logs)

**For Gmail:**
- ✅ Check spam/junk folder
- ✅ Wait a few seconds (sometimes delayed)
- ✅ Check server logs for errors

### ❌ Server won't start

- ✅ Check all environment variables are set correctly
- ✅ Make sure no syntax errors in `.env` file
- ✅ Restart the server after changing `.env`

---

## Quick Checklist

- [ ] Created Mailtrap account OR enabled Gmail 2-Step Verification
- [ ] Got SMTP credentials (Mailtrap username/password OR Gmail app password)
- [ ] Added email config to `.env` file
- [ ] Restarted the server
- [ ] Tested registration
- [ ] Verified email received (Mailtrap inbox OR Gmail)

---

## Which Should I Choose?

**Choose Mailtrap if:**
- ✅ You want to avoid sending test emails to real addresses
- ✅ You want a nice web UI to view emails
- ✅ You're working in a team (everyone can see test emails)
- ✅ You want the easiest setup

**Choose Gmail if:**
- ✅ You want to test with real email delivery
- ✅ You already have Gmail set up
- ✅ You want to see how emails look in actual email clients

**Recommendation:** Start with **Mailtrap** - it's easier and safer for development!

---

## Next Steps

Once development emails are working:
1. Test the registration flow
2. Test OTP resend functionality
3. Test workspace invitations
4. When ready for production, switch to Resend (see `EMAIL_SETUP.md`)

