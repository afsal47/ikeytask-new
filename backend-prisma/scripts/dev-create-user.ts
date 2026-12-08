/**
 * LOCAL DEV HELPER - NOT PART OF THE RECOVERED APP.
 * NEVER RUN THIS AGAINST PRODUCTION.
 *
 * There is no equivalent of this file in Old or Server. It creates one verified user that can
 * log in with email and password, without sending a verification email. It writes the same rows
 * as AuthService.register() followed by AuthService.verifyOTP() for a new email:
 *   - users:      verified and Active, password hashed with bcrypt (10 rounds)
 *   - workspaces: one personal Free workspace owned by the user
 *   - email_otps: the used (verified) email_verification record
 * Registration creates no membership, role, type, preference or audit log rows, so neither does this.
 *
 * It only runs when the database name in .env's DATABASE_URL is exactly "ikey_task_recovery".
 *
 * Required environment variables:
 *   DEV_USER_EMAIL, DEV_USER_PASSWORD, DEV_USER_FIRST_NAME, DEV_USER_LAST_NAME
 *
 * Run from backend-prisma with: npx ts-node scripts/dev-create-user.ts
 */

import * as fs from 'fs';
import * as path from 'path';
import * as bcrypt from 'bcrypt';
import * as dotenv from 'dotenv';
import { isEmail } from 'class-validator';
import { Prisma, PrismaClient } from '@prisma/client';

const ALLOWED_DATABASE = 'ikey_task_recovery';
const SALT_ROUNDS = 10; // Same as AuthService.register()
const MIN_PASSWORD_LENGTH = 6; // Same as RegisterDto

/**
 * Read DATABASE_URL from the .env file itself, so a DATABASE_URL left over in the shell is
 * ignored, and refuse anything but the recovery database.
 */
function loadDatabaseUrl(): string {
  const envPath = path.resolve(__dirname, '..', '.env');
  if (!fs.existsSync(envPath)) {
    throw new Error(`.env not found at ${envPath}`);
  }

  const databaseUrl = dotenv.parse(fs.readFileSync(envPath)).DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is missing from .env');
  }

  let host: string;
  let database: string;
  try {
    const url = new URL(databaseUrl);
    host = url.host;
    database = decodeURIComponent(url.pathname.replace(/^\//, ''));
  } catch {
    // The original error can contain the whole URL, including the password
    throw new Error('DATABASE_URL in .env is not a valid URL (value hidden)');
  }

  console.log(`Target: host=${host} database=${database} (credentials hidden)`);

  if (database !== ALLOWED_DATABASE) {
    throw new Error(`REFUSED: database name is "${database}", only "${ALLOWED_DATABASE}" is allowed`);
  }

  return databaseUrl;
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value || !value.trim()) {
    throw new Error(`Environment variable ${name} is required`);
  }
  return value;
}

/**
 * Copy of AuthService.generateUniqueUsername() (private there)
 */
async function generateUniqueUsername(tx: Prisma.TransactionClient, email: string): Promise<string> {
  const baseUsername = email.split('@')[0].replace(/\./g, '_').replace(/[^a-z0-9_]/g, '') || 'user';

  let username = baseUsername;
  let exists = await tx.user.findFirst({ where: { userName: username } });

  if (exists) {
    username = `${baseUsername}_${Math.random().toString(36).substring(2, 8)}`;
    exists = await tx.user.findFirst({ where: { userName: username } });

    if (exists) {
      username = `${baseUsername}_${Date.now().toString().slice(-6)}`;
    }
  }

  return username;
}

async function main() {
  const databaseUrl = loadDatabaseUrl();

  const email = requireEnv('DEV_USER_EMAIL').toLowerCase().trim();
  const password = requireEnv('DEV_USER_PASSWORD'); // Not trimmed, same as registration
  const firstName = requireEnv('DEV_USER_FIRST_NAME').trim();
  const lastName = requireEnv('DEV_USER_LAST_NAME').trim();

  if (!isEmail(email)) {
    throw new Error('DEV_USER_EMAIL is not a valid email address');
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`DEV_USER_PASSWORD must be at least ${MIN_PASSWORD_LENGTH} characters`);
  }

  // Hash before the transaction to keep it short
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const otpCode = Math.floor(1000 + Math.random() * 9000).toString();
  const otpHash = await bcrypt.hash(otpCode, SALT_ROUNDS);

  const prisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });

  try {
    const { user, workspace } = await prisma.$transaction(
      async (tx) => {
        // Second check, on the database we are really connected to
        const [current] = await tx.$queryRaw<{ name: string }[]>`SELECT current_database()::text AS name`;
        if (current?.name !== ALLOWED_DATABASE) {
          throw new Error(`REFUSED: connected to database "${current?.name}", only "${ALLOWED_DATABASE}" is allowed`);
        }

        const existingUser = await tx.user.findUnique({ where: { email } });
        if (existingUser) {
          throw new Error(`A user with email ${email} already exists (id ${existingUser.id}). Nothing was changed.`);
        }

        const userName = await generateUniqueUsername(tx, email);

        const user = await tx.user.create({
          data: {
            firstName,
            lastName,
            userName,
            email,
            password: passwordHash,
            emailVerified: true,
            status: 'Active',
          },
        });

        const workspace = await tx.workspace.create({
          data: {
            workspaceCode: `WS-${Date.now()}`,
            workspaceName: `${userName}'s Workspace`,
            description: `Personal workspace for ${userName}`,
            status: 'Active',
            subscriptionTier: 'Free',
            maxProjects: 5,
            maxStorageMB: 1000,
            currentStorageMB: 0,
            ownerId: user.id,
          },
        });

        // The record a completed OTP registration leaves behind, already used
        await tx.emailOTP.create({
          data: {
            userId: user.id,
            email,
            otpCode,
            otpHash,
            purpose: 'email_verification',
            expiresAt: new Date(Date.now() + 10 * 60 * 1000),
            verified: true,
            verifiedAt: new Date(),
            registrationData: JSON.stringify({ firstName, lastName, passwordHash }),
          },
        });

        return { user, workspace };
      },
      { maxWait: 10000, timeout: 30000 }, // The database is on a remote server
    );

    console.log('Dev user created:');
    console.log(`  id:        ${user.id}`);
    console.log(`  email:     ${user.email}`);
    console.log(`  username:  ${user.userName}`);
    console.log(`  workspace: ${workspace.workspaceName} (${workspace.workspaceCode}, id ${workspace.id})`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(`ERROR: ${error instanceof Error ? error.message : error}`);
  process.exit(1);
});
