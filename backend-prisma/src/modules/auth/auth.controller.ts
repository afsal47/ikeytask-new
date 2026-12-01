import { Controller, Post, Body, HttpCode, HttpStatus, Logger, Get, UseGuards, Req, Res, Put, UnauthorizedException } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiResponse, ApiBody, ApiBearerAuth } from "@nestjs/swagger";
import { AuthService } from "./auth.service";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto, VerifyOTPDto, ResendOtpDto } from "./dto/register.dto";
import { UpdateProfileDto } from "./dto/profile.dto";
import { UpdatePreferencesDto } from "./dto/preferences.dto";
import { FirebaseTokenDto } from "./dto/firebase-token.dto";
import { CompleteRegistrationDto } from "./dto/complete-registration.dto";
import { ForgotPasswordDto } from "./dto/forgot-password.dto";
import { VerifyResetOtpDto } from "./dto/verify-reset-otp.dto";
import { ResetPasswordDto } from "./dto/reset-password.dto";
import { Public } from "../../common/decorators/public.decorator";
import { AuthGuard } from "@nestjs/passport";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { Request, Response } from "express";
import { CurrentUser } from "../../common/decorators/current-user.decorator";

@ApiTags('auth')
@Controller("auth")
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post("login")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'User login' })
  @ApiBody({ type: LoginDto })
  @ApiResponse({ status: 200, description: 'Login successful' })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Public()
  @Post("firebase-token")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Exchange Firebase ID token for app JWT (OTP login)' })
  @ApiBody({ type: FirebaseTokenDto })
  @ApiResponse({ status: 200, description: 'Token exchanged successfully' })
  @ApiResponse({ status: 401, description: 'Invalid Firebase token' })
  async exchangeFirebaseToken(@Body() body: FirebaseTokenDto) {
    return this.authService.exchangeFirebaseToken(body.idToken);
  }

  @Public()
  @Post("complete-registration")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Complete registration after Firebase OTP verification' })
  @ApiBody({ type: CompleteRegistrationDto })
  @ApiResponse({ status: 200, description: 'Registration complete, returns login response' })
  @ApiResponse({ status: 401, description: 'Invalid Firebase token' })
  async completeRegistration(@Body() body: CompleteRegistrationDto) {
    return this.authService.completeRegistration(body);
  }

  @Public()
  @Post("register")
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'User registration' })
  @ApiBody({ type: RegisterDto })
  @ApiResponse({ status: 201, description: 'User registered successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input or user already exists' })
  async register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @Public()
  @Post("verify-otp")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify OTP code' })
  @ApiBody({ type: VerifyOTPDto })
  @ApiResponse({ status: 200, description: 'OTP verified successfully' })
  @ApiResponse({ status: 400, description: 'Invalid or expired OTP' })
  async verifyOTP(@Body() verifyOTPDto: VerifyOTPDto) {
    return this.authService.verifyOTP(verifyOTPDto.email, verifyOTPDto.otpCode);
  }

  @Public()
  @Post("resend-otp")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Resend OTP code' })
  @ApiBody({ type: ResendOtpDto })
  @ApiResponse({ status: 200, description: 'OTP resent successfully' })
  @ApiResponse({ status: 400, description: 'Invalid or throttled request' })
  async resendOTP(@Body() body: ResendOtpDto) {
    return this.authService.resendOTP(body.email);
  }

  @Public()
  @Post("forgot-password")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request password reset (sends OTP to email)' })
  @ApiBody({ type: ForgotPasswordDto })
  @ApiResponse({ status: 200, description: 'If account exists, OTP sent' })
  async forgotPassword(@Body() body: ForgotPasswordDto) {
    return this.authService.forgotPassword(body.email);
  }

  @Public()
  @Post("verify-reset-otp")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify reset OTP and get short-lived reset token' })
  @ApiBody({ type: VerifyResetOtpDto })
  @ApiResponse({ status: 200, description: 'Returns resetToken for set-new-password step' })
  @ApiResponse({ status: 400, description: 'Invalid or expired OTP' })
  async verifyResetOtp(@Body() body: VerifyResetOtpDto) {
    return this.authService.verifyResetOtp(body.email, body.otpCode);
  }

  @Public()
  @Post("reset-password")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Set new password using reset token' })
  @ApiBody({ type: ResetPasswordDto })
  @ApiResponse({ status: 200, description: 'Password reset successfully' })
  @ApiResponse({ status: 401, description: 'Invalid or expired reset token' })
  async resetPassword(@Body() body: ResetPasswordDto) {
    return this.authService.resetPassword(body.resetToken, body.newPassword);
  }

  @Public()
  @Get("google")
  @UseGuards(AuthGuard("google"))
  async googleAuth() {
    // Passport will automatically redirect to Google OAuth page
    // This method should not be reached as Passport intercepts the request
  }

  @Public()
  @Get("google/callback")
  @UseGuards(AuthGuard("google"))
  async googleAuthCallback(@Req() req: Request, @Res() res: Response) {
    const googleUser = req.user as any;

    try {
      const result = await this.authService.handleGoogleAuth(googleUser);

      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:4200';
      const userData = encodeURIComponent(JSON.stringify(result.user));
      return res.redirect(`${frontendUrl}/auth/google/callback?token=${result.access_token}&user=${userData}`);
    } catch (error: any) {
      this.logger.error('Google OAuth error:', error);
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:4200';
      return res.redirect(`${frontendUrl}/auth/login?error=${encodeURIComponent(error.message || 'Authentication failed')}`);
    }
  }

  @UseGuards(JwtAuthGuard)
  @Get("profile")
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiResponse({ status: 200, description: 'Profile retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getProfile(@CurrentUser() user: any) {
    if (!user || !user.id) {
      throw new UnauthorizedException('User not authenticated');
    }
    return this.authService.getProfile(user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Put("profile")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update user profile' })
  @ApiBody({ type: UpdateProfileDto })
  @ApiResponse({ status: 200, description: 'Profile updated successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async updateProfile(
    @CurrentUser() user: any,
    @Body() profileDto: UpdateProfileDto
  ) {
    if (!user || !user.id) {
      throw new UnauthorizedException('User not authenticated');
    }
    return this.authService.updateProfile(user.id, profileDto);
  }

  @UseGuards(JwtAuthGuard)
  @Put("preferences")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update user preferences' })
  @ApiBody({ type: UpdatePreferencesDto })
  @ApiResponse({ status: 200, description: 'Preferences updated successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async updatePreferences(
    @CurrentUser() user: any,
    @Body() preferencesDto: UpdatePreferencesDto
  ) {
    if (!user || !user.id) {
      throw new UnauthorizedException('User not authenticated');
    }
    return this.authService.updatePreferences(user.id, preferencesDto);
  }

  @UseGuards(JwtAuthGuard)
  @Get("preferences")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get user preferences' })
  @ApiResponse({ status: 200, description: 'Preferences retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getPreferences(@CurrentUser() user: any) {
    if (!user || !user.id) {
      throw new UnauthorizedException('User not authenticated');
    }
    return this.authService.getPreferences(user.id);
  }
}
