# Setting up Database with pgAdmin

## Step 1: Create Database in pgAdmin

1. **Open pgAdmin** (from Start Menu or desktop shortcut)

2. **Connect to your PostgreSQL server:**
   - In the left panel, expand "Servers"
   - Click on your PostgreSQL server (usually "PostgreSQL 16" or similar)
   - Enter your PostgreSQL password if prompted
   - If you don't see a server, right-click "Servers" → Register → Server
     - Name: `PostgreSQL` (or any name)
     - Host: `localhost`
     - Port: `5432`
     - Username: `postgres`
     - Password: (the password you set during PostgreSQL installation)

3. **Create the database:**
   - Right-click on "Databases" (under your server)
   - Select "Create" → "Database..."
   - In the "Database" field, enter: `ikey_task`
   - Click "Save"

## Step 2: Find Your Connection Details

To update the `.env` file, you'll need:
- **Username:** Usually `postgres` (check in pgAdmin under your server properties)
- **Password:** The password you use to connect to pgAdmin
- **Port:** Usually `5432` (check in pgAdmin under your server properties)
- **Database:** `ikey_task` (the one you just created)

## Step 3: Update .env File

The connection string format is:
```
postgresql://USERNAME:PASSWORD@localhost:PORT/ikey_task?schema=public
```

Example:
```
postgresql://postgres:yourpassword@localhost:5432/ikey_task?schema=public
```

## Step 4: Test Connection

After updating `.env`, test the connection:
```powershell
cd backend-prisma
npx prisma db pull
```

If successful, proceed with migrations:
```powershell
npx prisma generate
npx prisma migrate reset
```
