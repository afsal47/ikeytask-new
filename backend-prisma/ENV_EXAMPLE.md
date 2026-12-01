# Environment Variables Configuration

Create a `.env` file in the `backend-prisma` directory with the following variables:

```env
# Database Configuration
# For PostgreSQL: postgresql://user:password@localhost:5432/database_name?schema=public&connection_limit=10&pool_timeout=20
# For SQLite: file:./prisma/dev.db
# Connection pooling parameters (PostgreSQL):
# - connection_limit: Maximum number of connections in the pool (default: 10)
# - pool_timeout: Timeout in seconds for getting a connection (default: 10)
DATABASE_URL=postgresql://user:password@localhost:5432/ikey_task?schema=public&connection_limit=10&pool_timeout=20

# Server Configuration
PORT=3000
NODE_ENV=production

# JWT Configuration
# IMPORTANT: Use a strong, random secret (minimum 32 characters)
# Generate one with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-min-32-characters
JWT_EXPIRES_IN=24h

# CORS Configuration
# In production, set this to your frontend URL (e.g., https://app.yourdomain.com)
# Multiple origins can be separated by commas: https://app1.com,https://app2.com
# REQUIRED in production - application will not start without it
CORS_ORIGIN=https://app.yourdomain.com

# Auto-Seeding Configuration
# Set to 'true' to automatically seed database on startup if needed
# This will create permissions, global Owner role, and global Admin role
# Recommended for production deployments
AUTO_SEED_ON_STARTUP=true
```

## Required Variables

The following variables are **REQUIRED** and the application will not start without them:
- `DATABASE_URL` - Database connection string
- `JWT_SECRET` - Secret key for JWT token signing

## Production-Specific Variables

The following variables are **REQUIRED in production**:
- `CORS_ORIGIN` - Frontend URL(s) for CORS

## Optional Variables

- `PORT` - Server port (default: 3000)
- `NODE_ENV` - Environment mode (development/production)
- `JWT_EXPIRES_IN` - JWT token expiration (default: 24h)
- `AUTO_SEED_ON_STARTUP` - Auto-seed database on startup (default: false, recommended: true for production)

## Connection Pooling (PostgreSQL)

For PostgreSQL, you can configure connection pooling in the `DATABASE_URL`:
```
postgresql://user:password@host:port/database?connection_limit=10&pool_timeout=20
```

- `connection_limit`: Maximum number of connections (recommended: 10-20)
- `pool_timeout`: Timeout in seconds (recommended: 20)

## Security Notes

1. **Never commit `.env` file to version control**
2. **Use strong, random JWT_SECRET** (minimum 32 characters)
3. **In production, always set CORS_ORIGIN** to your actual frontend domain
4. **Use environment-specific values** for different environments (dev/staging/prod)

