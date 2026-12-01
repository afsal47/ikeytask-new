# How to Get Mailtrap Credentials - Step by Step

Follow these exact steps to get all your Mailtrap SMTP credentials.

## Step 1: Sign Up for Mailtrap

1. Go to [https://mailtrap.io](https://mailtrap.io)
2. Click **"Sign Up"** (top right corner)
3. Choose one of these options:
   - **Sign up with Google** (easiest)
   - **Sign up with GitHub**
   - **Sign up with Email** (enter email and password)
4. Verify your email if required

## Step 2: Access Your Inbox

After signing up, you'll be automatically logged in and see:

1. **Dashboard** with your first inbox (usually named "Inbox" or "My Inbox")
2. Click on the **inbox name** to open it
   - It might be in the left sidebar
   - Or in the main dashboard area

## Step 3: Get SMTP Credentials

1. **Inside your inbox**, look for tabs at the top:
   - **Inbox** (default - shows emails)
   - **SMTP Settings** ← **Click this tab**

2. **In SMTP Settings tab**, you'll see:
   - Different email client options (Gmail, Outlook, etc.)
   - **Look for "Nodemailer"** in the dropdown/list
   - **Click on "Nodemailer"**

3. **You'll now see your credentials displayed:**
   ```
   Host: sandbox.smtp.mailtrap.io
   Port: 2525
   Username: [your unique username - long string]
   Password: [your unique password - long string]
   ```

## Step 4: Copy Each Value

Here's what each value is and where to find it:

### ✅ EMAIL_PROVIDER
**Value:** `smtp`  
**Where:** This is fixed - always use `smtp` for Mailtrap

### ✅ EMAIL_HOST
**Value:** `sandbox.smtp.mailtrap.io`  
**Where:** In the SMTP Settings → Nodemailer section, under "Host"  
**Note:** This is the same for everyone - it's Mailtrap's server address

### ✅ EMAIL_PORT
**Value:** `2525`  
**Where:** In the SMTP Settings → Nodemailer section, under "Port"  
**Note:** This is the same for everyone - Mailtrap uses port 2525

### ✅ EMAIL_SECURE
**Value:** `false`  
**Where:** This is fixed - Mailtrap doesn't use SSL/TLS on port 2525

### ✅ EMAIL_USER
**Value:** Your unique Mailtrap username  
**Where:** In the SMTP Settings → Nodemailer section, under "Username"  
**Example:** `a1b2c3d4e5f6g7` (long alphanumeric string)  
**Important:** This is YOUR unique username - copy it exactly

### ✅ EMAIL_PASSWORD
**Value:** Your unique Mailtrap password  
**Where:** In the SMTP Settings → Nodemailer section, under "Password"  
**Example:** `h8i9j0k1l2m3n4` (long alphanumeric string)  
**Important:** This is YOUR unique password - copy it exactly

### ✅ EMAIL_FROM
**Value:** `"Your App Name" <test@example.com>`  
**Where:** You create this yourself - it's the "from" address  
**Example:** `"Ikey Task" <test@example.com>`  
**Note:** 
- The name in quotes is what users see
- The email can be anything (it's just for display)
- Mailtrap will catch it anyway, so it doesn't need to be real

## Step 5: Fill in Your `.env` File

Open `backend-prisma/.env` and add:

```env
EMAIL_PROVIDER=smtp
EMAIL_HOST=sandbox.smtp.mailtrap.io
EMAIL_PORT=2525
EMAIL_SECURE=false
EMAIL_USER=paste-your-actual-username-here
EMAIL_PASSWORD=paste-your-actual-password-here
EMAIL_FROM="Ikey Task App" <test@example.com>
```

**Replace:**
- `paste-your-actual-username-here` → Your Mailtrap username
- `paste-your-actual-password-here` → Your Mailtrap password

## Visual Guide (What You'll See)

```
Mailtrap Dashboard
├── Left Sidebar
│   └── Inboxes
│       └── 📧 My Inbox (click this)
│
└── Main Area (after clicking inbox)
    ├── [Inbox] tab (shows emails)
    ├── [SMTP Settings] tab ← CLICK THIS
    │   └── Select: Nodemailer
    │       ├── Host: sandbox.smtp.mailtrap.io
    │       ├── Port: 2525
    │       ├── Username: abc123def456... ← COPY THIS
    │       └── Password: xyz789uvw012... ← COPY THIS
    └── [API] tab (not needed for SMTP)
```

## Quick Checklist

- [ ] Signed up at mailtrap.io
- [ ] Opened my inbox
- [ ] Clicked "SMTP Settings" tab
- [ ] Selected "Nodemailer"
- [ ] Copied Host: `sandbox.smtp.mailtrap.io`
- [ ] Copied Port: `2525`
- [ ] Copied Username: `[my unique username]`
- [ ] Copied Password: `[my unique password]`
- [ ] Added all to `.env` file
- [ ] Restarted server

## Example `.env` Section

```env
# Email Configuration - Mailtrap
EMAIL_PROVIDER=smtp
EMAIL_HOST=sandbox.smtp.mailtrap.io
EMAIL_PORT=2525
EMAIL_SECURE=false
EMAIL_USER=a1b2c3d4e5f6g7h8i9j0k1l2m3
EMAIL_PASSWORD=n4o5p6q7r8s9t0u1v2w3x4y5z6
EMAIL_FROM="Ikey Task" <test@example.com>
FRONTEND_URL=http://localhost:4200
```

## Important Notes

1. **Username and Password are unique** - Each Mailtrap account has different credentials
2. **Don't share them** - Keep them private (they're in `.env` which should be in `.gitignore`)
3. **They don't change** - Once you have them, they stay the same
4. **Free tier** - Mailtrap free account allows 500 emails/month (perfect for development)

## Troubleshooting

### Can't find SMTP Settings?
- Make sure you clicked on your **inbox** first (not just the dashboard)
- Look for tabs at the top of the inbox view
- It might be called "SMTP" or "SMTP Settings"

### Can't find Nodemailer?
- Scroll through the list of email clients
- Look for "Nodemailer" or "Node.js"
- It should be in the list of options

### Credentials not working?
- Double-check you copied the entire username and password (they're long!)
- Make sure no extra spaces before/after
- Try regenerating: Inbox Settings → Regenerate credentials

## After Setup

1. Restart your server: `npm run start:dev`
2. Register a test user
3. Go back to Mailtrap inbox
4. You should see the OTP email appear! 🎉

---

**That's it!** Once you have these credentials in your `.env` file, emails will automatically go to your Mailtrap inbox instead of real email addresses.

