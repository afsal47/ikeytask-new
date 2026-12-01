# 🚨 EMERGENCY FIX - Run This NOW!

## Your Issue
Google login works, but no Projects/Members/Roles showing in sidebar.

## Quick Fix (2 minutes)

### Option 1: Using pgAdmin or DBeaver
1. Open your database tool
2. Run the file: `QUICK_FIX_GOOGLE_LOGIN.sql`
3. Logout from your app
4. Login again with Google
5. ✅ Projects, Members, Roles should now appear!

### Option 2: Using Command Line
```bash
cd backend-prisma
psql -U your_username -d your_database_name -f QUICK_FIX_GOOGLE_LOGIN.sql
```

Replace:
- `your_username` with your PostgreSQL username
- `your_database_name` with your database name

### Option 3: Using Database URL from .env
```bash
cd backend-prisma
psql "your-database-url-from-env" -f QUICK_FIX_GOOGLE_LOGIN.sql
```

---

## What It Does
✅ Finds your Google user  
✅ Creates/updates Owner role with ALL permissions  
✅ Links user to Owner role  
✅ Creates UserWorkspace entry  
✅ Sets you as workspace owner  

---

## After Running
1. **Logout** from your app (important!)
2. **Login again** with Google
3. Check sidebar - should see:
   - ✅ Dashboard
   - ✅ Projects
   - ✅ Members  
   - ✅ Roles
   - ✅ Shifts

---

## Need Help?
If you get errors, share the output and I'll help debug!


