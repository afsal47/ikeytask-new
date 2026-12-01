# Quick Fix: Admin Has No Access After Deployment

## 🔴 Problem
After deploying to Hostinger VPS, the admin user can login but has no access to anything.

## ✅ Solution

### Step 1: SSH into Your VPS
```bash
ssh your-username@your-vps-ip
cd /path/to/your/backend
```

### Step 2: Run Database Seed
This will create/update the admin user and ensure they have proper access:

```bash
NODE_ENV=production npm run db:seed:prod
```

**OR** if that doesn't work:

```bash
NODE_ENV=production npx ts-node prisma/seed.ts
```

### Step 3: Verify Admin User
After seeding, you should be able to login with:
- **Email:** `admin@example.com`
- **Password:** `Admin@123`

### Step 4: Change Password Immediately
After first login, change the password to something secure!

---

## 🔍 What the Seed Does

The seed script (now fixed) will:
1. ✅ Create permissions
2. ✅ Create default tenant
3. ✅ Create default workspace
4. ✅ Create Admin role with all permissions
5. ✅ Create admin user
6. ✅ **Create UserWorkspace entry** (this was missing before - now fixed!)
7. ✅ Seed workstation types

---

## 🐛 If Seed Doesn't Work

### Option 1: Check Database Connection
```bash
npx prisma db pull
```

### Option 2: Verify Environment Variables
Make sure your `.env` file has:
```env
DATABASE_URL=postgresql://...
NODE_ENV=production
```

### Option 3: Manual Fix via SQL
If seed still doesn't work, you can manually create the UserWorkspace entry:

```sql
-- First, get the IDs
SELECT id, email FROM users WHERE email = 'admin@example.com';
SELECT id FROM workspaces WHERE "workspaceCode" = 'WS-001';
SELECT id FROM roles WHERE name = 'Admin';

-- Then create UserWorkspace (replace with actual IDs)
INSERT INTO user_workspaces ("tenantId", "userId", "workspaceId", "roleId", "defaultWorkspace", status, "createdDate")
VALUES (
  1,  -- tenantId (usually 1 for default tenant)
  1,  -- userId (from first query)
  1,  -- workspaceId (from second query)
  1,  -- roleId (from third query)
  true,
  'Active',
  NOW()
)
ON CONFLICT ("userId", "workspaceId") 
DO UPDATE SET 
  "roleId" = EXCLUDED."roleId",
  status = 'Active',
  "defaultWorkspace" = true;
```

---

## 📋 Complete Deployment Checklist

Make sure you've done ALL of these:

- [ ] Uploaded `dist/`, `prisma/`, `package.json`, `package-lock.json`
- [ ] Created `.env` file with correct values
- [ ] Ran `npm install --production`
- [ ] Ran `npx prisma generate`
- [ ] Ran `npx prisma migrate deploy`
- [ ] **Ran `NODE_ENV=production npm run db:seed:prod`** ← THIS IS CRITICAL!
- [ ] Started the application (PM2 or Hostinger Node.js manager)
- [ ] Tested login with admin credentials

---

## 🎯 Why This Happens

The application uses a `UserWorkspace` table to manage user access to workspaces. The seed script was creating the admin user but not creating the `UserWorkspace` entry, which is required for access. This has now been fixed in the seed script.

---

## 📞 Still Having Issues?

1. Check application logs: `pm2 logs ikey-backend`
2. Verify database connection works
3. Check that all migrations ran successfully
4. Ensure seed script completed without errors

