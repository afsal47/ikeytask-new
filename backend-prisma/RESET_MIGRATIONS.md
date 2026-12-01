# Reset Migrations for PostgreSQL

Since you switched from SQLite to PostgreSQL, you need to reset your migration history.

## Option 1: Clean Migration History (Recommended)

This will:
1. Backup the old migrations (optional)
2. Remove old SQLite migrations
3. Create a fresh PostgreSQL migration

### Steps:

1. **Backup old migrations (optional):**
   ```powershell
   # Create a backup folder
   mkdir prisma/migrations_backup
   # Copy old migrations
   xcopy /E /I prisma\migrations prisma\migrations_backup
   ```

2. **Remove old migrations:**
   ```powershell
   # Delete the migrations folder
   Remove-Item -Recurse -Force prisma\migrations
   ```

3. **Create fresh PostgreSQL migration:**
   ```powershell
   npx prisma migrate dev --name init_postgresql
   ```

This creates a clean migration history for PostgreSQL.

## Option 2: Keep Using `prisma db push`

If you don't need migration history right now, you can continue using:
```powershell
npx prisma db push
```

This syncs your schema directly without migrations. Good for development, but not ideal for production.

## Which Should You Choose?

- **Use Option 1** if you want proper migration history for version control and production
- **Use Option 2** if you're just developing and don't need migration tracking yet
