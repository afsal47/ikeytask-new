# PostgreSQL Migration Guide

This guide will help you migrate from SQLite to PostgreSQL for local development.

## Prerequisites

### 1. Install PostgreSQL

**On Windows (PowerShell/Command Prompt):**

**Option A: Install PostgreSQL for Windows**
1. Download PostgreSQL from: https://www.postgresql.org/download/windows/
2. Run the installer and follow the setup wizard
3. During installation, set a password for the `postgres` user (remember this!)
4. The installer will add PostgreSQL to your PATH automatically
5. PostgreSQL service should start automatically after installation

**Option B: Install via WSL2 (if you prefer Linux commands)**
```bash
# Open WSL terminal (not PowerShell)
wsl

# Then run:
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo service postgresql start
sudo -u postgres psql -c "ALTER USER postgres PASSWORD 'postgres';"
```

**Option C: Install via Docker (Recommended for easy setup)**
```powershell
# Install Docker Desktop for Windows first, then:
docker run --name postgres-ikey -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=ikey_task -p 5432:5432 -d postgres
```

**On macOS:**
```bash
# Using Homebrew
brew install postgresql@14
brew services start postgresql@14
```

**On Linux (Ubuntu/Debian):**
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

### 2. Create Database

**On Windows (PowerShell/Command Prompt):**

**If PostgreSQL is installed on Windows:**
```powershell
# Connect to PostgreSQL (use the password you set during installation)
psql -U postgres

# Or if psql is not in PATH, use full path:
# "C:\Program Files\PostgreSQL\<version>\bin\psql.exe" -U postgres

# Then in psql prompt:
CREATE DATABASE ikey_task;

# Create a user (optional, you can use 'postgres' user)
CREATE USER ikey_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE ikey_task TO ikey_user;

# Exit psql
\q
```

**If using WSL2:**
```bash
# In WSL terminal (not PowerShell)
sudo -u postgres psql

# Then run the same SQL commands above
```

**If using Docker:**
```powershell
# Database is already created with name 'ikey_task'
# Just connect to verify:
docker exec -it postgres-ikey psql -U postgres -d ikey_task
```

### 3. Update .env File

Edit `backend-prisma/.env` and update the `DATABASE_URL` with your credentials:

```env
DATABASE_URL="postgresql://USERNAME:PASSWORD@localhost:5432/ikey_task?schema=public"
```

**Example configurations:**
- Using default postgres user: `postgresql://postgres:postgres@localhost:5432/ikey_task?schema=public`
- Using custom user: `postgresql://ikey_user:your_password@localhost:5432/ikey_task?schema=public`

## Migration Steps

### Step 1: Install Prisma Client (if not already installed)

```bash
cd backend-prisma
npm install
```

### Step 2: Generate Prisma Client

```bash
npx prisma generate
```

### Step 3: Reset Database and Run Migrations

**Option A: Fresh Start (⚠️ This will delete all existing data)**
```bash
# Reset database and apply all migrations
npx prisma migrate reset

# This will:
# 1. Drop the database
# 2. Create a new database
# 3. Apply all migrations
# 4. Run seed script (if configured)
```

**Option B: Apply Existing Migrations (Recommended if you want to keep structure)**
```bash
# Apply all existing migrations to PostgreSQL
npx prisma migrate deploy

# Or if you want to create a new migration
npx prisma migrate dev --name init_postgresql
```

### Step 4: Verify Connection

```bash
# Open Prisma Studio to verify
npx prisma studio
```

This should open Prisma Studio connected to your PostgreSQL database.

## Data Migration (Optional)

If you have existing data in SQLite that you want to migrate to PostgreSQL:

### Option 1: Export from SQLite and Import to PostgreSQL

1. **Export SQLite data:**
   ```bash
   # Temporarily switch back to SQLite in schema.prisma
   # Then export data using a tool or manual SQL export
   ```

2. **Import to PostgreSQL:**
   ```bash
   psql -U postgres -d ikey_task -f exported_data.sql
   ```

### Option 2: Use a Migration Tool

Consider using tools like:
- `pgloader` - Can migrate directly from SQLite to PostgreSQL
- Manual data export/import scripts

## Troubleshooting

### Connection Issues

**Error: "password authentication failed"**
- Check your PostgreSQL password in the `.env` file
- **On Windows:** Verify PostgreSQL service is running: Open Services (services.msc) and check "postgresql-x64-XX" service
- **On WSL:** Verify PostgreSQL is running: `sudo service postgresql status`
- **On Windows:** Check PostgreSQL authentication settings in `C:\Program Files\PostgreSQL\<version>\data\pg_hba.conf`
- **On WSL:** Check PostgreSQL authentication settings in `/etc/postgresql/*/main/pg_hba.conf`

**Error: "database does not exist"**
- Create the database: `CREATE DATABASE ikey_task;`

**Error: "relation does not exist"**
- Run migrations: `npx prisma migrate deploy`

### Port Issues

If PostgreSQL is running on a different port, update the connection string:
```env
DATABASE_URL="postgresql://user:password@localhost:5433/ikey_task?schema=public"
```

### Permission Issues

If you encounter permission errors:

**On Windows:**
```powershell
psql -U postgres
GRANT ALL PRIVILEGES ON DATABASE ikey_task TO your_username;
\q
```

**On WSL:**
```bash
sudo -u postgres psql
GRANT ALL PRIVILEGES ON DATABASE ikey_task TO your_username;
\q
```

## Verify Migration

1. **Check database connection:**
   ```bash
   cd backend-prisma
   npx prisma db pull
   ```

2. **View database in Prisma Studio:**
   ```bash
   npx prisma studio
   ```

3. **Test your application:**
   ```bash
   npm run start:dev
   ```

## Rollback (if needed)

If you need to switch back to SQLite:

1. Update `schema.prisma`:
   ```prisma
   datasource db {
     provider = "sqlite"
     url      = env("DATABASE_URL")
   }
   ```

2. Update `.env`:
   ```env
   DATABASE_URL="file:./prisma/dev.db"
   ```

3. Regenerate Prisma Client:
   ```bash
   npx prisma generate
   npx prisma migrate reset
   ```

## Next Steps

After successful migration:
- ✅ Update your production `.env` if deploying
- ✅ Update CI/CD pipelines if applicable
- ✅ Test all database operations
- ✅ Backup your PostgreSQL database regularly
