import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  NotFoundException,
  InternalServerErrorException,
  Logger,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "../../core/prisma/prisma.service";
import * as bcrypt from "bcrypt";
import * as admin from "firebase-admin";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
import { UpdateProfileDto } from "./dto/profile.dto";
import { UpdatePreferencesDto } from "./dto/preferences.dto";
import { CompleteRegistrationDto } from "./dto/complete-registration.dto";
import { EmailService } from "../email/email.service";

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private emailService: EmailService,
    private configService: ConfigService,
  ) {
    this.initFirebaseAdmin();
  }

  /**
   * Lazily initialize the Firebase Admin SDK app (used for Firebase ID token
   * verification in the OTP/complete-registration flows). Safe to call more
   * than once — no-ops if an app is already initialized.
   */
  private initFirebaseAdmin() {
    if (admin.apps.length > 0) return;
    const projectId = this.configService.get<string>("FIREBASE_PROJECT_ID") || "ikey-task-24794";
    admin.initializeApp({ projectId });
  }

  /**
   * Find a user by email (if identifier contains '@') or by username (case-insensitive).
   * Includes ownership + active project membership data needed to resolve
   * workspace context / effective role at login time.
   */
  private async findUserByUsernameOrEmail(identifier: string) {
    const trimmed = identifier.trim();
    const isEmail = trimmed.includes('@');
    return this.prisma.user.findFirst({
      where: isEmail
        ? { email: trimmed.toLowerCase() }
        : { userName: { equals: trimmed, mode: 'insensitive' } },
      include: {
        ownedWorkspaces: true,
        projectMembers: {
          where: { status: 'Active' },
          include: {
            project: { include: { workspace: true } },
            projectRole: {
              include: {
                projectRolePermissions: { include: { permission: true } },
              },
            },
          },
        },
      },
    });
  }

  /**
   * Validate user credentials for login (used by LocalStrategy if needed)
   */
  async validateUserForLogin(identifier: string, password: string): Promise<any> {
    const user = await this.findUserByUsernameOrEmail(identifier);

    if (!user) {
      return null;
    }

    // Check if user has a password (not Google-only user)
    if (!user.password) {
      return null;
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return null;
    }

    // Check if email is verified
    if (!user.emailVerified) {
      return null;
    }

    // Check if user is active
    if (user.status !== 'Active') {
      return null;
    }

    return user;
  }

  async login(loginDto: LoginDto) {
    const identifier = loginDto.usernameOrEmail.trim();
    this.logger.log(`Login attempt for: ${identifier.includes('@') ? 'email' : 'username'}`);

    const user = await this.findUserByUsernameOrEmail(identifier);

    if (!user) {
      this.logger.warn(`Login failed: User not found for ${identifier.includes('@') ? 'email' : 'username'}`);
      throw new UnauthorizedException('Invalid username/email or password');
    }

    // Check if user has a password (not Google-only user)
    if (!user.password) {
      this.logger.warn(`Login failed: User ${user.id} has no password (Google-only account)`);
      throw new UnauthorizedException('This account was created with Google Sign-In. Please use Google Sign-In to login.');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(loginDto.password, user.password);
    if (!isPasswordValid) {
      this.logger.warn(`Login failed: Invalid password for user ${user.id}`);
      throw new UnauthorizedException('Invalid username/email or password');
    }

    // Check if email is verified
    if (!user.emailVerified) {
      this.logger.warn(`Login failed: Email not verified for user ${user.id}`);
      throw new UnauthorizedException('Please verify your email before logging in.');
    }

    // Check if user is active
    if (user.status !== 'Active') {
      this.logger.warn(`Login failed: User ${user.id} is not active (status: ${user.status})`);
      throw new UnauthorizedException('Your account is not active. Please contact support.');
    }

    this.logger.log(`✅ Login successful for user ${user.id} (${user.email})`);
    return this.generateLoginResponse(user);
  }

  async register(registerDto: RegisterDto) {
    return this.prisma.$transaction(async (tx) => {
      const normalizedEmail = registerDto.email.toLowerCase().trim();
      this.logger.log(`Registration attempt for email: ${normalizedEmail}`);

      // Check if user already exists globally (by email)
      let existingUser = await tx.user.findUnique({
        where: {
          email: normalizedEmail,
        },
      });

      if (!existingUser) {
        existingUser = await tx.user.findFirst({
          where: {
            email: normalizedEmail,
          },
        });
      }

      // Also check if there's a verified OTP with a userId (user was created during verification)
      if (!existingUser) {
        const verifiedOTPWithUser = await tx.emailOTP.findFirst({
          where: {
            email: normalizedEmail,
            purpose: 'email_verification',
            verified: true,
            userId: {
              not: null,
            },
          },
          include: {
            user: true,
          },
        });

        if (verifiedOTPWithUser?.user) {
          const userCheck = await tx.user.findUnique({
            where: { id: verifiedOTPWithUser.userId! },
          });

          if (userCheck) {
            existingUser = userCheck;
            this.logger.log(`Found user via verified OTP: ${existingUser.id}`);
          } else {
            this.logger.warn(`Found verified OTP with userId ${verifiedOTPWithUser.userId} but user doesn't exist - cleaning up OTP record`);
            await tx.emailOTP.update({
              where: { id: verifiedOTPWithUser.id },
              data: { userId: null },
            });
          }
        }
      }

      if (existingUser) {
        this.logger.log(`User found: ID=${existingUser.id}, Email=${existingUser.email}, Verified=${existingUser.emailVerified}, Status=${existingUser.status}`);

        if (!existingUser.emailVerified) {
          await tx.emailOTP.updateMany({
            where: {
              email: normalizedEmail,
              purpose: 'email_verification',
              verified: false,
            },
            data: {
              verified: true, // Mark old OTPs as "used" to invalidate them
            },
          });
          this.logger.log(`Invalidated old OTPs for unverified user ${existingUser.id} to allow re-registration`);
        } else {
          this.logger.warn(`Registration blocked: User ${existingUser.id} with email ${normalizedEmail} already exists and is verified`);
          throw new ConflictException(
            "User with this email already exists"
          );
        }
      } else {
        this.logger.log(`No existing user found for email: ${normalizedEmail}`);
      }

      const pendingOTP = await tx.emailOTP.findFirst({
        where: {
          email: registerDto.email.toLowerCase().trim(),
          purpose: 'email_verification',
          verified: false,
          expiresAt: {
            gt: new Date(),
          },
        },
      });

      if (pendingOTP) {
        throw new BadRequestException(
          "A verification code has already been sent to this email. Please check your email or wait for it to expire."
        );
      }

      const hashedPassword = await bcrypt.hash(registerDto.password, 10);

      const otpCode = Math.floor(1000 + Math.random() * 9000).toString();
      const otpHash = await bcrypt.hash(otpCode, 10);

      const expiresAt = new Date();
      expiresAt.setMinutes(expiresAt.getMinutes() + 10);

      const registrationData = JSON.stringify({
        firstName: registerDto.firstName.trim(),
        lastName: registerDto.lastName.trim(),
        passwordHash: hashedPassword,
      });

      let otpRecord;
      try {
        otpRecord = await tx.emailOTP.create({
          data: {
            userId: null,
            email: registerDto.email.toLowerCase().trim(),
            otpCode: otpCode,
            otpHash: otpHash,
            purpose: 'email_verification',
            expiresAt: expiresAt,
            registrationData: registrationData,
          },
        });
        this.logger.log(`OTP record created: ID=${otpRecord.id} for email=${normalizedEmail}`);
      } catch (error: any) {
        this.logger.error(`Failed to create OTP record for ${normalizedEmail}:`, error);
        if (error.code === 'P2002' || error.message?.includes('unique') || error.message?.includes('duplicate')) {
          const doubleCheckUser = await tx.user.findUnique({
            where: { email: normalizedEmail },
          });
          if (doubleCheckUser) {
            throw new ConflictException("User with this email already exists");
          }
        }
        throw error;
      }

      const isDevelopment = process.env.NODE_ENV === 'development' || process.env.NODE_ENV !== 'production';
      const allowDevFallback = isDevelopment || process.env.ALLOW_DEV_OTP_FALLBACK === 'true';

      try {
        await this.emailService.sendOTP(registerDto.email.toLowerCase().trim(), otpCode, 'email_verification');
        this.logger.log(`✅ OTP email sent successfully to ${registerDto.email}`);
      } catch (error: any) {
        this.logger.error(`❌ Failed to send OTP email to ${registerDto.email}:`, error);
        this.logger.error(`Error details:`, error.message || error);

        const isEmailLimitError = error?.name === 'EmailLimitError' ||
          error?.message?.includes('email limit') ||
          error?.response?.includes('email limit is reached');

        if (allowDevFallback && isEmailLimitError) {
          this.logger.warn(`⚠️ DEVELOPMENT MODE: Email limit reached. Returning OTP in response for testing.`);
          this.logger.warn(`⚠️ OTP for ${registerDto.email} is: ${otpCode}`);
          this.logger.warn(`⚠️ This is only enabled in development mode.`);

          // NOTE: unlike Old, the OTP itself is never echoed back in the response body here.
          return {
            message: 'Email service limit reached. OTP returned in response for development testing only.',
            email: registerDto.email.toLowerCase().trim(),
            warning: 'Email service limit reached. Check server logs for OTP in development mode.',
          };
        }

        await tx.emailOTP.delete({
          where: { id: otpRecord.id },
        });

        let errorMessage = 'Failed to send verification email. Please try again later.';
        if (isEmailLimitError) {
          errorMessage = 'Email service limit reached. Please contact support or try again later.';
        } else if (error?.responseCode === 535) {
          errorMessage = 'Email service configuration error. Please check your email provider settings.';
        }

        throw new BadRequestException(errorMessage);
      }

      // NOTE: unlike Old, the OTP itself is never echoed back in the response body here either.
      return {
        message: 'Verification code sent to your email. Please verify to complete registration.',
        email: registerDto.email.toLowerCase().trim(),
      };
    });
  }

  /**
   * Verify OTP, create the user account, and immediately log them in
   * (returns a full login response, unlike Old which required a separate login call).
   */
  async verifyOTP(email: string, otpCode: string) {
    const { userId } = await this.prisma.$transaction(async (tx) => {
      const otpRecord = await tx.emailOTP.findFirst({
        where: {
          email: email.toLowerCase().trim(),
          purpose: 'email_verification',
          verified: false,
        },
        orderBy: {
          createdDate: 'desc',
        },
      });

      if (!otpRecord) {
        throw new BadRequestException('Invalid or expired verification code');
      }

      if (otpRecord.expiresAt < new Date()) {
        throw new BadRequestException('Verification code has expired. Please request a new one.');
      }

      if (otpRecord.attempts >= otpRecord.maxAttempts) {
        throw new BadRequestException('Maximum verification attempts exceeded. Please request a new code.');
      }

      const isValid = otpRecord.otpCode === otpCode || await bcrypt.compare(otpCode, otpRecord.otpHash);

      if (!isValid) {
        await tx.emailOTP.update({
          where: { id: otpRecord.id },
          data: { attempts: otpRecord.attempts + 1 },
        });
        throw new BadRequestException('Invalid verification code');
      }

      await tx.emailOTP.update({
        where: { id: otpRecord.id },
        data: {
          verified: true,
          verifiedAt: new Date(),
        },
      });

      let user;
      if (otpRecord.userId) {
        user = await tx.user.update({
          where: { id: otpRecord.userId },
          data: {
            emailVerified: true,
            status: 'Active',
          },
        });
      } else {
        if (!otpRecord.registrationData) {
          throw new BadRequestException('Registration data not found. Please register again.');
        }

        const registrationData = JSON.parse(otpRecord.registrationData);
        const normalizedEmail = email.toLowerCase().trim();

        let existingUser = await tx.user.findUnique({
          where: { email: normalizedEmail },
        });

        if (existingUser) {
          this.logger.log(`User already exists for ${normalizedEmail}, updating instead of creating`);

          const ownsWorkspace = await tx.workspace.findFirst({
            where: { ownerId: existingUser.id },
          });

          if (!ownsWorkspace) {
            this.logger.log(`Existing user ${existingUser.id} has no workspace, creating one`);

            const userName = existingUser.userName || await this.generateUniqueUsername(tx, normalizedEmail);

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
                ownerId: existingUser.id,
              },
            });

            user = await tx.user.update({
              where: { id: existingUser.id },
              data: {
                firstName: registrationData.firstName,
                lastName: registrationData.lastName,
                userName: existingUser.userName || await this.generateUniqueUsername(tx, normalizedEmail),
                password: registrationData.passwordHash,
                emailVerified: true,
                status: 'Active',
              },
            });

            this.logger.log(`Workspace created for existing user ${user.id}`);
          } else {
            user = await tx.user.update({
              where: { id: existingUser.id },
              data: {
                firstName: registrationData.firstName,
                lastName: registrationData.lastName,
                userName: existingUser.userName || await this.generateUniqueUsername(tx, normalizedEmail),
                password: registrationData.passwordHash,
                emailVerified: true,
                status: 'Active',
              },
            });
          }
        } else {
          const userName = await this.generateUniqueUsername(tx, normalizedEmail);

          try {
            user = await tx.user.create({
              data: {
                firstName: registrationData.firstName,
                lastName: registrationData.lastName,
                userName: userName,
                email: normalizedEmail,
                password: registrationData.passwordHash,
                emailVerified: true,
                status: 'Active',
              },
            });
            this.logger.log(`User created successfully: ID=${user.id}, Email=${normalizedEmail}`);

            await tx.workspace.create({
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
            this.logger.log(`Workspace created for user ${user.id}`);
          } catch (error: any) {
            if (error.code === 'P2002' && error.meta?.target?.includes('email')) {
              this.logger.warn(`Unique constraint violation for ${normalizedEmail}, attempting to find existing user`);
              existingUser = await tx.user.findUnique({
                where: { email: normalizedEmail },
              });

              if (existingUser) {
                const ownsWorkspace = await tx.workspace.findFirst({ where: { ownerId: existingUser.id } });
                if (!ownsWorkspace) {
                  this.logger.log(`Existing user ${existingUser.id} (race condition) has no workspace, creating one`);
                  const userName = existingUser.userName || await this.generateUniqueUsername(tx, normalizedEmail);

                  await tx.workspace.create({
                    data: {
                      workspaceCode: `WS-${Date.now()}-${existingUser.id}`,
                      workspaceName: `${userName}'s Workspace`,
                      description: `Personal workspace for ${userName}`,
                      status: 'Active',
                      subscriptionTier: 'Free',
                      maxProjects: 5,
                      maxStorageMB: 1000,
                      currentStorageMB: 0,
                      ownerId: existingUser.id,
                    },
                  });

                  user = await tx.user.update({
                    where: { id: existingUser.id },
                    data: {
                      firstName: registrationData.firstName,
                      lastName: registrationData.lastName,
                      userName: existingUser.userName || await this.generateUniqueUsername(tx, normalizedEmail),
                      password: registrationData.passwordHash,
                      emailVerified: true,
                      status: 'Active',
                    },
                  });
                  this.logger.log(`Workspace created for existing user ${user.id} (race condition recovery)`);
                } else {
                  user = await tx.user.update({
                    where: { id: existingUser.id },
                    data: {
                      firstName: registrationData.firstName,
                      lastName: registrationData.lastName,
                      userName: existingUser.userName || await this.generateUniqueUsername(tx, normalizedEmail),
                      password: registrationData.passwordHash,
                      emailVerified: true,
                      status: 'Active',
                    },
                  });
                }
                this.logger.log(`Updated existing user: ID=${user.id}, Email=${normalizedEmail}`);
              } else {
                throw error;
              }
            } else {
              throw error;
            }
          }
        }

        await tx.emailOTP.update({
          where: { id: otpRecord.id },
          data: { userId: user.id },
        });
      }

      return { userId: user.id };
    });

    const userWithRelations = await this.getUserWithRelationsForLogin(userId);
    if (!userWithRelations) {
      throw new InternalServerErrorException('User not found after verification');
    }

    this.logger.log(`OTP verification complete, auto-login: ${userWithRelations.email}`);
    return this.generateLoginResponse(userWithRelations);
  }

  /**
   * Fetch a user with the ownership/project-membership relations needed by
   * generateLoginResponse. Extracted for reuse after transactional user creation.
   */
  private async getUserWithRelationsForLogin(userId: number) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        ownedWorkspaces: true,
        projectMembers: {
          where: { status: 'Active' },
          include: {
            project: { include: { workspace: true } },
            projectRole: {
              include: {
                projectRolePermissions: { include: { permission: true } },
              },
            },
          },
        },
      },
    });
  }

  /**
   * Complete registration after Firebase OTP verification: verify the Firebase ID
   * token, check it matches dto.email, then create (or finish an unverified) user
   * plus a personal workspace, and return a full login response.
   */
  async completeRegistration(dto: CompleteRegistrationDto) {
    let decoded: admin.auth.DecodedIdToken;
    try {
      decoded = await admin.auth().verifyIdToken(dto.idToken);
    } catch (err) {
      this.logger.warn("Firebase token verification failed:", err);
      throw new UnauthorizedException("Invalid or expired verification. Please try again.");
    }

    // KNOWN GAP (matches Server behavior, not a recovery bug): decoded.email_verified is
    // never checked — only that the token's email equals dto.email. Preserved to match
    // production; flagged for a deliberate fix decision later.
    const tokenEmail = (decoded.email || "").toLowerCase().trim();
    const normalizedEmail = dto.email.toLowerCase().trim();
    if (tokenEmail !== normalizedEmail) {
      throw new BadRequestException("Email does not match verification.");
    }

    const existingUser = await this.prisma.user.findFirst({
      where: { email: normalizedEmail },
    });
    if (existingUser && existingUser.emailVerified) {
      throw new ConflictException("User with this email already exists");
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const userName = await this.generateUniqueUsername(this.prisma, normalizedEmail);

    // KNOWN GAP (matches Server behavior, not a recovery bug): the user write and the
    // workspace create below are separate queries with no $transaction. If the workspace
    // create fails, the user is left verified with no workspace (and, unlike
    // exchangeFirebaseToken, a retry here hits the 409 above). Preserved to match
    // production; flagged for a deliberate fix decision later.
    let user;
    if (existingUser && !existingUser.emailVerified) {
      user = await this.prisma.user.update({
        where: { id: existingUser.id },
        data: {
          firstName: dto.firstName.trim(),
          lastName: dto.lastName.trim(),
          userName: existingUser.userName || userName,
          password: hashedPassword,
          emailVerified: true,
          status: "Active",
        },
      });
      const ownsWorkspace = await this.prisma.workspace.findFirst({
        where: { ownerId: user.id },
      });
      if (!ownsWorkspace) {
        // NOTE: matches Server — the workspace is named after the freshly generated
        // userName even when the existing user kept a different userName above.
        await this.prisma.workspace.create({
          data: {
            workspaceCode: `WS-${Date.now()}`,
            workspaceName: `${userName}'s Workspace`,
            description: `Personal workspace for ${userName}`,
            status: "Active",
            subscriptionTier: "Free",
            maxProjects: 5,
            maxStorageMB: 1000,
            currentStorageMB: 0,
            ownerId: user.id,
          },
        });
      }
    } else {
      user = await this.prisma.user.create({
        data: {
          firstName: dto.firstName.trim(),
          lastName: dto.lastName.trim(),
          userName,
          email: normalizedEmail,
          password: hashedPassword,
          emailVerified: true,
          status: "Active",
        },
      });
      await this.prisma.workspace.create({
        data: {
          workspaceCode: `WS-${Date.now()}`,
          workspaceName: `${userName}'s Workspace`,
          description: `Personal workspace for ${userName}`,
          status: "Active",
          subscriptionTier: "Free",
          maxProjects: 5,
          maxStorageMB: 1000,
          currentStorageMB: 0,
          ownerId: user.id,
        },
      });
    }

    const userWithRelations = await this.prisma.user.findUnique({
      where: { id: user.id },
      include: {
        ownedWorkspaces: true,
        projectMembers: {
          where: { status: "Active" },
          include: {
            project: { include: { workspace: true } },
            projectRole: {
              include: {
                projectRolePermissions: { include: { permission: true } },
              },
            },
          },
        },
      },
    });

    this.logger.log(`Firebase OTP registration complete: ${user.email}`);
    return this.generateLoginResponse(userWithRelations);
  }

  /**
   * Resend OTP
   */
  async resendOTP(email: string) {
    return this.prisma.$transaction(async (tx) => {
      const pendingOTP = await tx.emailOTP.findFirst({
        where: {
          email: email.toLowerCase().trim(),
          purpose: 'email_verification',
          verified: false,
        },
        orderBy: {
          createdDate: 'desc',
        },
      });

      if (!pendingOTP) {
        const user = await tx.user.findUnique({
          where: { email: email.toLowerCase().trim() },
        });

        if (user && user.emailVerified) {
          throw new BadRequestException('Email is already verified');
        }

        if (!user) {
          throw new NotFoundException('No pending registration found. Please register first.');
        }
      }

      const otpCode = Math.floor(1000 + Math.random() * 9000).toString();
      const otpHash = await bcrypt.hash(otpCode, 10);

      const expiresAt = new Date();
      expiresAt.setMinutes(expiresAt.getMinutes() + 10);

      await tx.emailOTP.create({
        data: {
          userId: pendingOTP?.userId || null,
          email: email.toLowerCase().trim(),
          otpCode: otpCode,
          otpHash: otpHash,
          purpose: 'email_verification',
          expiresAt: expiresAt,
          registrationData: pendingOTP?.registrationData || null,
        },
      });

      try {
        await this.emailService.sendOTP(email.toLowerCase().trim(), otpCode, 'email_verification');
        this.logger.log(`OTP email resent to ${email}`);
      } catch (error) {
        this.logger.error(`Failed to resend OTP email to ${email}:`, error);
        throw new BadRequestException('Failed to send verification email. Please try again later.');
      }

      // NOTE: unlike Old, the OTP itself is never echoed back in the response body here.
      return {
        message: 'Verification code sent to your email',
      };
    });
  }

  /**
   * Forgot password: email a 4-digit password_reset OTP (valid 10 minutes).
   * Returns the same generic message whether or not the account exists
   * (anti email-enumeration).
   */
  async forgotPassword(email: string) {
    const normalizedEmail = email.toLowerCase().trim();
    const user = await this.prisma.user.findFirst({
      where: { email: normalizedEmail },
    });

    if (!user) {
      this.logger.log(`Forgot password requested for unknown email: ${normalizedEmail}`);
      return {
        message: "If an account exists with this email, you will receive a verification code to reset your password.",
      };
    }

    // KNOWN GAP (matches Server behavior, not a recovery bug): users created by
    // exchangeFirebaseToken are stored with password: "" — falsy — so they land in this
    // branch and can never reset a password; no email is sent and the generic message is
    // returned. Preserved to match production; flagged for a deliberate fix decision later.
    if (!user.password) {
      this.logger.log(`Forgot password for Google-only user: ${normalizedEmail}`);
      return {
        message: "If an account exists with this email, you will receive a verification code to reset your password.",
      };
    }

    // KNOWN GAP (matches Server behavior, not a recovery bug): no rate limiting anywhere
    // (no throttler), OTPs come from Math.random (not a crypto RNG), and the 3-attempt
    // cap is per OTP row — each new forgot-password request creates a fresh row with
    // attempts reset, so guessing is effectively unlimited over time. Preserved to match
    // production; flagged for a deliberate fix decision later.
    const otpCode = Math.floor(1000 + Math.random() * 9000).toString();
    const otpHash = await bcrypt.hash(otpCode, 10);

    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 10);

    // KNOWN GAP (matches Server behavior, not a recovery bug): the OTP is stored in plain
    // text (otpCode) alongside its bcrypt hash (otpHash), and verifyResetOtp accepts a match
    // against either. Preserved to match production; flagged for a deliberate fix decision later.
    await this.prisma.emailOTP.create({
      data: {
        userId: user.id,
        email: normalizedEmail,
        otpCode,
        otpHash,
        purpose: 'password_reset',
        expiresAt,
      },
    });

    // NOTE: matches Server — on send failure the OTP row is NOT deleted (register does delete it).
    try {
      await this.emailService.sendOTP(normalizedEmail, otpCode, 'password_reset');
      this.logger.log(`Password reset OTP sent to ${normalizedEmail}`);
    } catch (error) {
      this.logger.error(`Failed to send password reset OTP to ${normalizedEmail}:`, error);
      throw new BadRequestException('Failed to send verification email. Please try again later.');
    }

    return {
      message: "If an account exists with this email, you will receive a verification code to reset your password.",
    };
  }

  /**
   * Verify the password_reset OTP and issue a short-lived (15m) reset token.
   * NOTE: error messages end with a full stop, unlike verifyOTP's — matches Server exactly.
   */
  async verifyResetOtp(email: string, otpCode: string) {
    const normalizedEmail = email.toLowerCase().trim();
    const otpRecord = await this.prisma.emailOTP.findFirst({
      where: {
        email: normalizedEmail,
        purpose: 'password_reset',
        verified: false,
      },
      orderBy: { createdDate: 'desc' },
    });

    if (!otpRecord) {
      throw new BadRequestException('Invalid or expired verification code.');
    }
    if (otpRecord.expiresAt < new Date()) {
      throw new BadRequestException('Verification code has expired. Please request a new one.');
    }
    if (otpRecord.attempts >= otpRecord.maxAttempts) {
      throw new BadRequestException('Maximum attempts exceeded. Please request a new code.');
    }

    const isValid = otpRecord.otpCode === otpCode || (await bcrypt.compare(otpCode, otpRecord.otpHash));
    if (!isValid) {
      await this.prisma.emailOTP.update({
        where: { id: otpRecord.id },
        data: { attempts: otpRecord.attempts + 1 },
      });
      throw new BadRequestException('Invalid verification code.');
    }

    const userId = otpRecord.userId;
    if (!userId) {
      throw new BadRequestException('Invalid reset request. Please try again.');
    }

    await this.prisma.emailOTP.update({
      where: { id: otpRecord.id },
      data: { verified: true, verifiedAt: new Date() },
    });

    // KNOWN GAP (matches Server behavior, not a recovery bug): the reset token is signed
    // with the JwtModule default secret (JWT_SECRET) — the same secret as access tokens —
    // and JwtStrategy.validate never checks payload.purpose. So for its 15 minutes this
    // token is accepted as a Bearer access token on every JwtAuthGuard route. Preserved to
    // match production; flagged for a deliberate fix decision later.
    const resetToken = this.jwtService.sign(
      { purpose: 'password_reset', sub: userId, email: normalizedEmail },
      { expiresIn: '15m' },
    );
    this.logger.log(`Reset OTP verified for user ${userId}, token issued`);
    return { resetToken };
  }

  /**
   * Set a new password using the reset token from verifyResetOtp.
   */
  async resetPassword(resetToken: string, newPassword: string) {
    let payload: any; // type inferred from usage — JWT payload { purpose, sub, email }
    try {
      payload = this.jwtService.verify(resetToken);
    } catch {
      throw new UnauthorizedException('Reset link has expired or is invalid. Please request a new code.');
    }

    if (payload.purpose !== 'password_reset' || typeof payload.sub !== 'number') {
      throw new UnauthorizedException('Invalid reset token.');
    }

    // KNOWN GAP (matches Server behavior, not a recovery bug): the reset token is never
    // marked as used, so it can reset the password again any number of times until it
    // expires (15m). User status is not checked and no sessions are revoked. Preserved to
    // match production; flagged for a deliberate fix decision later.
    const userId = payload.sub;
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    this.logger.log(`Password reset successful for user ${userId}`);
    return {
      message: 'Password reset successfully. You can now sign in with your new password.',
    };
  }

  /**
   * Generate a unique username from email
   * Extracts the part before @ and adds suffix if needed
   * Example: john.doe@example.com -> john_doe or john_doe_abc123 if exists
   * @param db - Prisma client or transaction client
   * @param email - User email address
   */
  private async generateUniqueUsername(db: any, email: string): Promise<string> {
    const emailParts = email.toLowerCase().trim().split('@');
    let baseUsername = emailParts[0];

    baseUsername = baseUsername.replace(/\./g, '_');
    baseUsername = baseUsername.replace(/[^a-z0-9_]/g, '');

    if (!baseUsername) {
      baseUsername = 'user';
    }

    let username = baseUsername;
    let exists = await db.user.findFirst({
      where: { userName: username },
    });

    if (exists) {
      const randomSuffix = Math.random().toString(36).substring(2, 8);
      username = `${baseUsername}_${randomSuffix}`;

      exists = await db.user.findFirst({
        where: { userName: username },
      });

      if (exists) {
        const timestamp = Date.now().toString().slice(-6);
        username = `${baseUsername}_${timestamp}`;
      }
    }

    return username;
  }

  private isValidPassword(password: string): boolean {
    const minLength = 8;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

    return (
      password.length >= minLength &&
      hasUpperCase &&
      hasLowerCase &&
      hasNumber &&
      hasSpecialChar
    );
  }

  /**
   * Handle Google OAuth callback
   * Returns user info and indicates if workspace selection is needed
   */
  async handleGoogleAuth(googleUser: any) {
    const { googleId, email, userName, profilePicture } = googleUser;

    let user = await this.prisma.user.findFirst({
      where: { googleId },
      include: {
        ownedWorkspaces: true,
        projectMembers: {
          where: { status: 'Active' },
          include: {
            project: { include: { workspace: true } },
            projectRole: {
              include: {
                projectRolePermissions: { include: { permission: true } },
              },
            },
          },
        },
      },
    });

    if (user) {
      const ownsWorkspace = await this.prisma.workspace.findFirst({
        where: { ownerId: user.id },
      });

      if (!ownsWorkspace) {
        this.logger.warn(`Existing user ${user.id} has no workspace. Creating one...`);

        await this.prisma.workspace.create({
          data: {
            workspaceCode: `WS-${Date.now()}`,
            workspaceName: `${user.userName}'s Workspace`,
            description: `Personal workspace for ${user.userName}`,
            status: 'Active',
            subscriptionTier: 'Free',
            maxProjects: 5,
            maxStorageMB: 1000,
            currentStorageMB: 0,
            ownerId: user.id,
          },
        });

        user = await this.prisma.user.findFirst({
          where: { id: user.id },
          include: {
            ownedWorkspaces: true,
            projectMembers: {
              where: { status: 'Active' },
              include: {
                project: { include: { workspace: true } },
                projectRole: {
                  include: {
                    projectRolePermissions: { include: { permission: true } },
                  },
                },
              },
            },
          },
        });

        this.logger.log(`✅ Created workspace for existing user: ${user!.email}`);
      }

      return this.generateLoginResponse(user);
    }

    const existingUserByEmail = await this.prisma.user.findFirst({
      where: { email },
      include: {
        ownedWorkspaces: true,
        projectMembers: {
          where: { status: 'Active' },
          include: {
            project: { include: { workspace: true } },
            projectRole: {
              include: {
                projectRolePermissions: { include: { permission: true } },
              },
            },
          },
        },
      },
    });

    if (existingUserByEmail) {
      user = await this.prisma.user.update({
        where: { id: existingUserByEmail.id },
        data: {
          googleId,
          profilePicture: profilePicture || existingUserByEmail.profilePicture,
        },
        include: {
          ownedWorkspaces: true,
          projectMembers: {
            where: { status: 'Active' },
            include: {
              project: { include: { workspace: true } },
              projectRole: {
                include: {
                  projectRolePermissions: { include: { permission: true } },
                },
              },
            },
          },
        },
      });

      return this.generateLoginResponse(user);
    }

    this.logger.log(`New Google user: ${email}. Creating user and workspace...`);

    const uniqueUserName = await this.generateUniqueUsername(this.prisma, email);

    const nameParts = userName.split(' ');
    const firstName = nameParts[0] || uniqueUserName;
    const lastName = nameParts.slice(1).join(' ') || '';

    const newUser = await this.prisma.user.create({
      data: {
        googleId,
        email,
        userName: uniqueUserName,
        firstName,
        lastName,
        profilePicture,
        emailVerified: true,
        status: 'Active',
        password: '',
      },
    });

    await this.prisma.workspace.create({
      data: {
        workspaceCode: `WS-${Date.now()}`,
        workspaceName: `${uniqueUserName}'s Workspace`,
        description: `Personal workspace for ${uniqueUserName}`,
        status: 'Active',
        subscriptionTier: 'Free',
        maxProjects: 5,
        maxStorageMB: 1000,
        currentStorageMB: 0,
        ownerId: newUser.id,
      },
    });

    user = await this.prisma.user.findUnique({
      where: { id: newUser.id },
      include: {
        ownedWorkspaces: true,
        projectMembers: {
          where: { status: 'Active' },
          include: {
            project: { include: { workspace: true } },
            projectRole: {
              include: {
                projectRolePermissions: { include: { permission: true } },
              },
            },
          },
        },
      },
    });

    this.logger.log(`✅ Created new Google user with workspace: ${user!.email}`);
    return this.generateLoginResponse(user);
  }

  /**
   * Exchange a Firebase ID token for an app JWT (Firebase OTP login): verify the token,
   * then log in the existing user by email or create a new user + personal workspace.
   */
  async exchangeFirebaseToken(idToken: string) {
    let decoded: admin.auth.DecodedIdToken;
    try {
      decoded = await admin.auth().verifyIdToken(idToken);
    } catch (err) {
      this.logger.warn("Firebase token verification failed:", err);
      throw new UnauthorizedException("Invalid or expired verification. Please try again.");
    }

    // KNOWN GAP (matches Server behavior, not a recovery bug): decoded.email_verified is
    // never checked — any Firebase token carrying an email logs in (or creates) that
    // account. Preserved to match production; flagged for a deliberate fix decision later.
    const email = (decoded.email || "").toLowerCase().trim();
    if (!email) {
      throw new UnauthorizedException("Email not found in token.");
    }

    let user = await this.prisma.user.findFirst({
      where: { email },
      include: {
        ownedWorkspaces: true,
        projectMembers: {
          where: { status: "Active" },
          include: {
            project: { include: { workspace: true } },
            projectRole: {
              include: {
                projectRolePermissions: { include: { permission: true } },
              },
            },
          },
        },
      },
    });

    // KNOWN GAP (matches Server behavior, not a recovery bug): no $transaction in this
    // flow — user and workspace writes are separate queries, so a failed workspace create
    // leaves a user without a workspace (the existing-user branch below re-creates one on
    // the next login). Preserved to match production; flagged for a deliberate fix decision later.
    if (user) {
      if (user.status !== "Active") {
        throw new UnauthorizedException("Your account is not active. Please contact support.");
      }

      const ownsWorkspace = await this.prisma.workspace.findFirst({
        where: { ownerId: user.id },
      });
      if (!ownsWorkspace) {
        await this.prisma.workspace.create({
          data: {
            workspaceCode: `WS-${Date.now()}`,
            workspaceName: `${user.userName || "User"}'s Workspace`,
            description: `Personal workspace`,
            status: "Active",
            subscriptionTier: "Free",
            maxProjects: 5,
            maxStorageMB: 1000,
            currentStorageMB: 0,
            ownerId: user.id,
          },
        });
        user = await this.prisma.user.findFirst({
          where: { id: user.id },
          include: {
            ownedWorkspaces: true,
            projectMembers: {
              where: { status: "Active" },
              include: {
                project: { include: { workspace: true } },
                projectRole: {
                  include: {
                    projectRolePermissions: { include: { permission: true } },
                  },
                },
              },
            },
          },
        });
      }

      this.logger.log(`Firebase OTP login for existing user: ${user!.email}`);
      return this.generateLoginResponse(user);
    }

    this.logger.log(`New Firebase OTP user: ${email}. Creating user and workspace...`);
    const uniqueUserName = await this.generateUniqueUsername(this.prisma, email);

    // NOTE: matches Server — password is "" (see the Firebase-users gap comment in
    // forgotPassword: these users can never reset a password).
    const newUser = await this.prisma.user.create({
      data: {
        email,
        userName: uniqueUserName,
        firstName: uniqueUserName,
        lastName: "",
        emailVerified: true,
        status: "Active",
        password: "",
      },
    });

    await this.prisma.workspace.create({
      data: {
        workspaceCode: `WS-${Date.now()}`,
        workspaceName: `${uniqueUserName}'s Workspace`,
        description: `Personal workspace for ${uniqueUserName}`,
        status: "Active",
        subscriptionTier: "Free",
        maxProjects: 5,
        maxStorageMB: 1000,
        currentStorageMB: 0,
        ownerId: newUser.id,
      },
    });

    user = await this.prisma.user.findUnique({
      where: { id: newUser.id },
      include: {
        ownedWorkspaces: true,
        projectMembers: {
          where: { status: "Active" },
          include: {
            project: { include: { workspace: true } },
            projectRole: {
              include: {
                projectRolePermissions: { include: { permission: true } },
              },
            },
          },
        },
      },
    });

    this.logger.log(`✅ Created new Firebase OTP user with workspace: ${user!.email}`);
    return this.generateLoginResponse(user);
  }

  /**
   * Generate login response (reusable for login, Google auth, and OTP auto-login)
   *
   * JWT payload shape (claims signed into access_token): { sub, email, workspaceId, roleId, role }
   * roleId is always null here — a real ProjectRole id is only ever signed by switchWorkspace
   * (a workspaces-module concern, not reconstructed as part of this auth module pass).
   */
  private async generateLoginResponse(user: any) {
    const owned: any[] = user.ownedWorkspaces || []; // type inferred from usage + schema
    const firstOwned = owned.find((ws) => ws.ownerId === user.id) || owned[0];
    const defaultWorkspace = firstOwned || null;
    const currentWorkspaceId: number | null = defaultWorkspace?.id || null; // type inferred from usage + schema
    const isOwner: boolean = defaultWorkspace?.ownerId === user.id; // type inferred from usage + schema

    let roleName = isOwner ? 'Owner' : 'No Role';
    let permissions: string[] = [];

    if (isOwner) {
      const allPerms = await this.prisma.permission.findMany({ select: { code: true } });
      permissions = allPerms.map((p) => p.code);
    }

    const payload = {
      sub: user.id,
      email: user.email,
      workspaceId: currentWorkspaceId,
      roleId: null,
      role: roleName,
    };

    const workspacesPayload = defaultWorkspace
      ? [
          {
            id: defaultWorkspace.id,
            ownerId: defaultWorkspace.ownerId || null,
            workspaceCode: defaultWorkspace.workspaceCode,
            workspaceName: defaultWorkspace.workspaceName,
            description: defaultWorkspace.description || null,
            status: defaultWorkspace.status,
            subscriptionTier: defaultWorkspace.subscriptionTier || null,
            maxProjects: defaultWorkspace.maxProjects || null,
            maxStorageMB: defaultWorkspace.maxStorageMB || null,
            currentStorageMB: defaultWorkspace.currentStorageMB || null,
            defaultWorkspace: true,
            isOwner: defaultWorkspace.ownerId === user.id,
          },
        ]
      : [];

    this.logger.log(`[generateLoginResponse] User ID: ${user.id}, default workspace: ${currentWorkspaceId}, isOwner: ${isOwner}`);

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName ?? null,
        lastName: user.lastName ?? null,
        userName: user.userName,
        profilePicture: user.profilePicture ?? null,
        role: roleName,
        roleId: null,
        isOwner,
        roleDetails: roleName !== 'No Role' ? { id: 0, name: roleName, permissions } : null,
        workspaceId: currentWorkspaceId,
        tenantName: user?.tenantName || null,
        workspaces: workspacesPayload,
        userWorkspaces: [], // NOTE: always empty — UserWorkspace model removed, claim kept for shape compatibility only
      },
    };
  }

  /**
   * Get the current user's profile. Returns { user } with basic fields only
   * (no workspace or role data).
   */
  async getProfile(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        userName: true,
        email: true,
        profilePicture: true,
        emailVerified: true,
        status: true,
        createdDate: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return { user };
  }

  /**
   * Update user profile (name, profile picture)
   */
  async updateProfile(userId: number, profileDto: UpdateProfileDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const userName = (profileDto.userName?.trim() || `${profileDto.firstName} ${profileDto.lastName}`.trim()) || null;

    if (userName) {
      const existing = await this.prisma.user.findFirst({
        where: {
          userName: { equals: userName, mode: 'insensitive' },
          id: { not: userId },
        },
      });
      if (existing) {
        throw new ConflictException('Username already taken');
      }
    }

    const updateData: any = { // type inferred from usage
      firstName: profileDto.firstName.trim(),
      lastName: profileDto.lastName.trim(),
      userName: userName,
    };
    if (profileDto.profilePicture !== undefined) {
      updateData.profilePicture = profileDto.profilePicture || null;
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        userName: true,
        email: true,
        profilePicture: true,
        emailVerified: true,
        status: true,
        createdDate: true,
      },
    });

    return {
      message: 'Profile updated successfully',
      user: updatedUser,
    };
  }

  /**
   * Update user preferences (timezone, formats, etc.)
   */
  async updatePreferences(userId: number, preferencesDto: UpdatePreferencesDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const preferences = await this.prisma.userPreference.upsert({
      where: { userId },
      update: {
        timezone: preferencesDto.timezone,
        timeFormat: preferencesDto.timeFormat,
        dateFormat: preferencesDto.dateFormat,
        language: preferencesDto.language,
        theme: preferencesDto.theme,
        updatedDate: new Date(),
      },
      create: {
        userId,
        timezone: preferencesDto.timezone || 'UTC',
        timeFormat: preferencesDto.timeFormat || '24h',
        dateFormat: preferencesDto.dateFormat || 'YYYY-MM-DD',
        language: preferencesDto.language || 'en',
        theme: preferencesDto.theme || 'light',
      },
    });

    return {
      message: 'Preferences updated successfully',
      preferences: preferences,
    };
  }

  /**
   * Get user preferences
   */
  async getPreferences(userId: number) {
    const preferences = await this.prisma.userPreference.findUnique({
      where: { userId },
    });

    if (!preferences) {
      return {
        timezone: 'UTC',
        timeFormat: '24h',
        dateFormat: 'YYYY-MM-DD',
        language: 'en',
        theme: 'light',
      };
    }

    return preferences;
  }
}
