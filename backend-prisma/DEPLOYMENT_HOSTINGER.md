# Backend Deployment Guide for Hostinger

## Files to Upload via WinSCP

Upload these files/folders to your Hostinger Node.js app directory:

### Required Files:
1. **`dist/`** folder - Entire folder with compiled JavaScript
2. **`prisma/`** folder - Entire folder (contains schema and migrations)
3. **`package.json`** - Dependencies configuration
4. **`package-lock.json`** - Lock file for exact dependency versions
5. **`tsconfig.json`** - TypeScript configuration (optional but recommended)

### Do NOT Upload:
- ❌ `node_modules/` - Will be installed on server
- ❌ `.env` - Create on server (see below)
- ❌ `src/` - Not needed (use `dist/` instead)
- ❌ `uploads/` - Create empty folder on server if needed
- ❌ `.git/` - Not needed
- ❌ `*.md` files - Documentation (optional)

## Step-by-Step Deployment

### Step 1: Upload Files
1. Connect to Hostinger via WinSCP
2. Navigate to your Node.js app directory (usually in `domains/yourdomain.com/` or a dedicated Node.js folder)
3. Upload the required files/folders listed above

### Step 2: Create `.env` File on Server
Create a `.env` file in your backend directory with these variables:

```env
# Database Configuration (Get from Hostinger database panel)
DATABASE_URL=postgresql://username:password@host:5432/database_name?schema=public&connection_limit=10&pool_timeout=20

# Server Configuration
PORT=3000
NODE_ENV=production

# JWT Configuration (Generate a strong secret!)
JWT_SECRET=your-super-secret-jwt-key-minimum-32-characters-long
JWT_EXPIRES_IN=24h

# CORS Configuration (Your frontend URL)
CORS_ORIGIN=https://yourdomain.com
```

**Important:**
- Get `DATABASE_URL` from Hostinger's database panel
- Generate a strong `JWT_SECRET` (minimum 32 characters)
- Set `CORS_ORIGIN` to your actual frontend domain

### Step 3: SSH into Hostinger
1. Connect via SSH (use Hostinger's SSH credentials)
2. Navigate to your backend directory:
   ```bash
   cd /path/to/your/backend
   ```

### Step 4: Install Dependencies
```bash
npm install --production
```

### Step 5: Generate Prisma Client
```bash
npx prisma generate
```

### Step 6: Run Database Migrations
```bash
npx prisma migrate deploy
```

### Step 7: Create Uploads Folder (if needed)
```bash
mkdir -p uploads
chmod 755 uploads
```

### Step 8: Start the Application

#### Option A: Using Hostinger Node.js App Manager
1. Go to Hostinger control panel
2. Navigate to Node.js apps
3. Configure your app:
   - **Startup File**: `dist/src/main.js`
   - **Node Version**: 18.x or 20.x (check your package.json)
   - **Port**: 3000 (or your configured PORT)
   - **Environment Variables**: Add from `.env` file

#### Option B: Using PM2 (if available)
```bash
# Install PM2 globally (if not installed)
npm install -g pm2

# Start the app
pm2 start dist/src/main.js --name ikey-backend

# Save PM2 configuration
pm2 save

# Set PM2 to start on server reboot
pm2 startup
```

### Step 9: Verify Deployment
1. Check if the app is running:
   ```bash
   pm2 status
   # or
   ps aux | grep node
   ```

2. Test the API endpoint:
   ```bash
   curl http://localhost:3000/api
   ```

3. Check logs:
   ```bash
   pm2 logs ikey-backend
   # or check Hostinger's Node.js app logs
   ```

## Troubleshooting

### App Won't Start
- Check `.env` file exists and has all required variables
- Verify `DATABASE_URL` is correct
- Check Node.js version matches (should be 18+ or 20+)
- Review logs for errors

### Database Connection Issues
- Verify `DATABASE_URL` format is correct
- Check database credentials in Hostinger panel
- Ensure database server allows connections from your app server
- Test connection: `npx prisma db pull`

### CORS Errors
- Verify `CORS_ORIGIN` matches your frontend URL exactly
- Check for trailing slashes (should match exactly)
- For multiple origins, separate with commas

### Prisma Issues
- Run `npx prisma generate` again
- Check if `prisma/` folder was uploaded correctly
- Verify `schema.prisma` exists in `prisma/` folder

## Production Checklist

- [ ] All files uploaded to server
- [ ] `.env` file created with production values
- [ ] Dependencies installed (`npm install --production`)
- [ ] Prisma client generated (`npx prisma generate`)
- [ ] Database migrations run (`npx prisma migrate deploy`)
- [ ] Uploads folder created (if needed)
- [ ] Application started and running
- [ ] API endpoints accessible
- [ ] CORS configured correctly
- [ ] Logs checked for errors

## Updating the Application

When you need to update:

1. Build locally: `npm run build`
2. Upload new `dist/` folder (replace old one)
3. Upload new `package.json` and `package-lock.json` if dependencies changed
4. SSH and run:
   ```bash
   npm install --production
   npx prisma generate
   npx prisma migrate deploy
   ```
5. Restart the app:
   ```bash
   pm2 restart ikey-backend
   # or restart via Hostinger Node.js app manager
   ```

## Security Notes

1. **Never commit `.env` to version control**
2. **Use strong JWT_SECRET** (minimum 32 characters, random)
3. **Set CORS_ORIGIN** to your actual frontend domain
4. **Keep dependencies updated** (`npm audit`)
5. **Use HTTPS** in production
6. **Restrict database access** to your app server only












