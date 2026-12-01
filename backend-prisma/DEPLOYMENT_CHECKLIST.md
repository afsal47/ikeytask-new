# Hostinger VPS Deployment Checklist

## 🚀 Complete Deployment Steps

### 1. **Backend Deployment**

#### Step 1.1: Build the Backend
```bash
cd backend-prisma
npm run build
```

#### Step 1.2: Upload Files to Hostinger VPS
Upload these files/folders via WinSCP or FTP:
- ✅ `dist/` folder (entire folder)
- ✅ `prisma/` folder (entire folder - contains schema and migrations)
- ✅ `package.json`
- ✅ `package-lock.json`

#### Step 1.3: Create `.env` File on Server
SSH into your Hostinger VPS and create `.env` file in the backend directory:

```env
# Database Configuration (Get from Hostinger database panel)
DATABASE_URL=postgresql://username:password@host:5432/database_name?schema=public&connection_limit=10&pool_timeout=20

# Server Configuration
PORT=3000
NODE_ENV=production

# JWT Configuration (Generate a strong secret!)
# Generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
JWT_SECRET=your-super-secret-jwt-key-minimum-32-characters-long
JWT_EXPIRES_IN=24h

# CORS Configuration (Your frontend URL - NO trailing slash!)
CORS_ORIGIN=https://yourdomain.com

# Auto-Seeding (Optional - recommended for production)
# Set to 'true' to automatically seed database on startup if needed
AUTO_SEED_ON_STARTUP=true
```

#### Step 1.4: Install Dependencies and Setup
SSH into your VPS and run:

```bash
cd /path/to/your/backend
npm install --production
npx prisma generate
npx prisma migrate deploy
```

#### Step 1.5: **Database Seeding** ⚠️

You have two options:

**Option A: Automatic Seeding on Startup (Recommended for Production)**

Add this to your `.env` file:
```env
AUTO_SEED_ON_STARTUP=true
```

The server will automatically seed the database when it starts if seeding is needed. This is perfect for production deployments where you can't manually run commands.

**Option B: Manual Seeding**

If you prefer to seed manually, run:

```bash
# For production (creates admin with default credentials)
NODE_ENV=production npm run db:seed:prod

# OR use the direct command:
NODE_ENV=production npx ts-node prisma/seed.ts
```

**Default Admin Credentials (after seeding):**
- Email: `admin@example.com`
- Password: `Admin@123`

**⚠️ IMPORTANT:** After first login, change the admin password immediately!

#### Step 1.6: Create Uploads Folder (if needed)
```bash
mkdir -p uploads
chmod 755 uploads
```

#### Step 1.7: Start the Application

**Option A: Using Hostinger Node.js App Manager**
1. Go to Hostinger control panel
2. Navigate to Node.js apps
3. Configure:
   - **Startup File**: `dist/src/main.js`
   - **Node Version**: 18.x or 20.x
   - **Port**: 3000
   - **Environment Variables**: Add from `.env` file

**Option B: Using PM2**
```bash
npm install -g pm2
pm2 start dist/src/main.js --name ikey-backend
pm2 save
pm2 startup
```

---

### 2. **Frontend Deployment**

#### Step 2.1: Build the Frontend
```bash
cd frontend-angular
npm run build
```

#### Step 2.2: Update Environment Configuration
Before building, ensure `src/environments/environment.prod.ts` has the correct API URL:

```typescript
export const environment = {
  production: true,
  apiUrl: 'https://your-backend-domain.com/api'  // Your backend API URL
};
```

#### Step 2.3: Upload Build Files
Upload the contents of `dist/frontend-angular/` (or `dist/` depending on your Angular config) to your web server directory (usually `public_html/` or `domains/yourdomain.com/public_html/`).

#### Step 2.4: Configure Web Server
Ensure your web server (Apache/Nginx) is configured to:
- Serve Angular files
- Handle client-side routing (redirect all routes to `index.html`)

---

## 🔧 Post-Deployment: Fix Admin Access Issues

If the admin user has no access after deployment, follow these steps:

### Issue: Admin User Exists But Has No Access

This usually means the `UserWorkspace` entry is missing. The seed script should create it, but if it doesn't, you can fix it manually:

#### Option 1: Re-run Seed (Recommended)
```bash
cd /path/to/your/backend
NODE_ENV=production npm run db:seed:prod
```

#### Option 2: Manual Fix via Database
Connect to your database and run:

```sql
-- Find the admin user and workspace IDs
SELECT id, email, "tenantId", "workspaceId" FROM users WHERE email = 'admin@example.com';
SELECT id, "workspaceCode", "tenantId" FROM workspaces WHERE "workspaceCode" = 'WS-001';

-- Find the Admin role ID
SELECT id, name, "tenantId" FROM roles WHERE name = 'Admin' AND "tenantId" = <tenant_id>;

-- Create UserWorkspace entry (replace IDs with actual values)
INSERT INTO user_workspaces ("tenantId", "userId", "workspaceId", "roleId", "defaultWorkspace", status, "createdDate")
VALUES (
  <tenant_id>,
  <user_id>,
  <workspace_id>,
  <role_id>,
  true,
  'Active',
  NOW()
);
```

#### Option 3: Use Prisma Studio (Easier)
```bash
cd /path/to/your/backend
npx prisma studio
```

Then manually create the `UserWorkspace` entry through the UI.

---

## ✅ Verification Checklist

After deployment, verify:

- [ ] Backend is running (check `https://your-backend-domain.com/api/health`)
- [ ] Database migrations completed successfully
- [ ] Database seed completed successfully
- [ ] Admin user can login with `admin@example.com` / `Admin@123`
- [ ] Admin user has access to workspaces and can see data
- [ ] Frontend can connect to backend API
- [ ] CORS is configured correctly (no CORS errors in browser console)
- [ ] File uploads work (if applicable)

---

## 🐛 Troubleshooting

### Admin Can't Login
1. **Check if user exists:**
   ```bash
   # Connect to database and check
   SELECT id, email, status FROM users WHERE email = 'admin@example.com';
   ```

2. **Check if UserWorkspace exists:**
   ```sql
   SELECT * FROM user_workspaces WHERE "userId" = <admin_user_id>;
   ```

3. **Re-run seed:**
   ```bash
   NODE_ENV=production npm run db:seed:prod
   ```

### Admin Can Login But Has No Access
1. **Check UserWorkspace entry exists:**
   ```sql
   SELECT uw.*, r.name as role_name, w."workspaceName"
   FROM user_workspaces uw
   LEFT JOIN roles r ON uw."roleId" = r.id
   LEFT JOIN workspaces w ON uw."workspaceId" = w.id
   WHERE uw."userId" = <admin_user_id>;
   ```

2. **Check role has permissions:**
   ```sql
   SELECT COUNT(*) as permission_count
   FROM role_permissions
   WHERE "roleId" = <admin_role_id>;
   ```

3. **If UserWorkspace is missing, create it** (see Option 2 above)

### Database Connection Issues
- Verify `DATABASE_URL` in `.env` is correct
- Check database credentials in Hostinger panel
- Test connection: `npx prisma db pull`

### CORS Errors
- Verify `CORS_ORIGIN` in `.env` matches frontend URL exactly (no trailing slash)
- Check browser console for exact CORS error
- Ensure backend is running and accessible

---

## 📝 Important Notes

1. **Always run seed after migrations** - This creates essential data (admin user, permissions, roles, etc.)

2. **Change default admin password** - After first login, immediately change the password from `Admin@123` to something secure

3. **Environment variables** - Make sure all required variables are set in `.env` file

4. **Database migrations** - Always run `npx prisma migrate deploy` (not `migrate dev`) in production

5. **UserWorkspace requirement** - Users need a `UserWorkspace` entry to access workspaces. The seed script should create this, but verify it exists.

---

## 🔄 Updating the Application

When you need to update:

1. **Backend:**
   ```bash
   # Locally
   npm run build
   
   # Upload new dist/ folder
   # SSH and run:
   npm install --production
   npx prisma generate
   npx prisma migrate deploy
   # Restart app (pm2 restart ikey-backend)
   ```

2. **Frontend:**
   ```bash
   # Locally
   npm run build
   # Upload new dist/ files
   ```

---

## 📞 Support

If you continue to have issues:
1. Check application logs: `pm2 logs ikey-backend` or check Hostinger logs
2. Verify database connection
3. Check all environment variables are set correctly
4. Ensure seed script ran successfully

