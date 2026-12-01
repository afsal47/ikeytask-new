# PostgreSQL Setup for Windows (Without Docker)

## Step 1: Download and Install PostgreSQL

1. **Download PostgreSQL:**
   - Go to: https://www.postgresql.org/download/windows/
   - Click "Download the installer" from EnterpriseDB
   - Download the latest version (e.g., PostgreSQL 16.x)

2. **Run the Installer:**
   - Double-click the downloaded `.exe` file
   - Click "Next" through the setup wizard
   - **Important:** When prompted, set a password for the `postgres` superuser
     - **Remember this password!** You'll need it for the DATABASE_URL
   - Keep the default port (5432) unless you have a conflict
   - Complete the installation

3. **Verify Installation:**
   - PostgreSQL service should start automatically
   - You can verify in Services (press `Win + R`, type `services.msc`, look for "postgresql-x64-XX")

## Step 2: Add PostgreSQL to PATH (if needed)

If `psql` command doesn't work in PowerShell:

1. Find your PostgreSQL installation path (usually):
   ```
   C:\Program Files\PostgreSQL\<version>\bin
   ```

2. Add to PATH:
   - Press `Win + X` → System → Advanced system settings
   - Click "Environment Variables"
   - Under "System variables", find "Path" and click "Edit"
   - Click "New" and add: `C:\Program Files\PostgreSQL\<version>\bin`
   - Replace `<version>` with your PostgreSQL version (e.g., `16`)
   - Click OK on all dialogs
   - **Restart PowerShell** for changes to take effect

## Step 3: Create the Database

Open PowerShell and run:

```powershell
# Connect to PostgreSQL (enter the password you set during installation)
psql -U postgres
```

If `psql` is not found, use the full path:
```powershell
& "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres
```
(Replace `16` with your PostgreSQL version)

Once connected, run these SQL commands:

```sql
CREATE DATABASE ikey_task;
\q
```

## Step 4: Update .env File

Edit `backend-prisma/.env` and update the `DATABASE_URL`:

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/ikey_task?schema=public"
```

Replace `YOUR_PASSWORD` with the password you set during PostgreSQL installation.

## Step 5: Run Migrations

```powershell
cd backend-prisma
npx prisma generate
npx prisma migrate reset
```

## Troubleshooting

### "psql: command not found"
- Add PostgreSQL bin folder to PATH (see Step 2)
- Or use the full path: `"C:\Program Files\PostgreSQL\<version>\bin\psql.exe"`

### "password authentication failed"
- Make sure you're using the correct password you set during installation
- Check the `.env` file has the correct password

### "database does not exist"
- Make sure you created the database (Step 3)
- Verify by running: `psql -U postgres -l` (lists all databases)

### PostgreSQL service not running
- Open Services (`Win + R` → `services.msc`)
- Find "postgresql-x64-XX" service
- Right-click → Start

### Can't connect to localhost:5432
- Check if PostgreSQL is running (see above)
- Verify the port in Services or PostgreSQL configuration

## Alternative: Using pgAdmin (GUI Tool)

If you prefer a GUI:

1. **pgAdmin** is installed with PostgreSQL
2. Open pgAdmin from Start Menu
3. Connect to your server (password you set during installation)
4. Right-click "Databases" → Create → Database
5. Name it: `ikey_task`
6. Click Save

Then proceed with Step 4 and 5 above.
