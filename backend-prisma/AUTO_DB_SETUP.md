# Automatic Database Setup

The database will be created automatically! No manual steps needed.

## Step 1: Update .env Password

Edit `backend-prisma/.env` and update the password in `DATABASE_URL`:

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/ikey_task?schema=public"
```

Replace `YOUR_PASSWORD` with your actual PostgreSQL password (the one you use in pgAdmin).

**If your username is not `postgres`, update that too:**
```env
DATABASE_URL="postgresql://YOUR_USERNAME:YOUR_PASSWORD@localhost:5432/ikey_task?schema=public"
```

## Step 2: Run the Auto-Create Script

```powershell
cd backend-prisma
npm run db:create
```

This will automatically:
- ✅ Connect to PostgreSQL
- ✅ Create the `ikey_task` database
- ✅ Verify it was created

## Step 3: Run Migrations

After the database is created:

```powershell
npx prisma generate
npx prisma migrate reset
```

That's it! The database is ready to use.

## Troubleshooting

**If you get "authentication failed":**
- Check your password in `.env` matches your PostgreSQL password
- Verify PostgreSQL service is running (check in Services or pgAdmin)

**If you get "connection refused":**
- Make sure PostgreSQL is running
- Check the port (usually 5432) in your `.env`
