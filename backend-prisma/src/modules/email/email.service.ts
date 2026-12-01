import { Injectable, Logger } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { Resend } from 'resend';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private resend: Resend | null = null;
  private emailProvider: 'smtp' | 'resend';

  constructor(
    private mailerService: MailerService,
    private configService: ConfigService,
  ) {
    this.emailProvider = (this.configService.get('EMAIL_PROVIDER') || 'smtp') as 'smtp' | 'resend';
    
    if (this.emailProvider === 'resend') {
      const apiKey = this.configService.get('RESEND_API_KEY');
      if (apiKey) {
        this.resend = new Resend(apiKey);
        this.logger.log('Email service initialized with Resend');
      } else {
        this.logger.warn('RESEND_API_KEY not found, falling back to SMTP');
        this.emailProvider = 'smtp';
      }
    } else {
      this.logger.log('Email service initialized with SMTP');
    }
  }

  /**
   * Send OTP verification email
   */
  async sendOTP(email: string, otp: string, purpose: string = 'email_verification'): Promise<void> {
    const subject = 'Your Verification Code';
    const html = this.getOTPEmailTemplate(otp, purpose);

    try {
      if (this.emailProvider === 'resend') {
        await this.sendViaResend(email, subject, html);
      } else {
        await this.sendViaSMTP(email, subject, html);
      }
      this.logger.log(`OTP email sent successfully to ${email}`);
    } catch (error) {
      this.logger.error(`Error sending OTP email to ${email}:`, error);
      throw error;
    }
  }

  /**
   * Send workspace invitation email
   */
  async sendWorkspaceInvitation(
    email: string,
    workspaceName: string,
    inviterName: string,
    invitationLink: string,
  ): Promise<void> {
    const subject = `Invitation to join ${workspaceName}`;
    const html = this.getInvitationEmailTemplate(workspaceName, inviterName, invitationLink);

    try {
      if (this.emailProvider === 'resend') {
        await this.sendViaResend(email, subject, html);
      } else {
        await this.sendViaSMTP(email, subject, html);
      }
      this.logger.log(`✅ Invitation email sent successfully to ${email}`);
    } catch (error: any) {
      this.logger.error(`❌ Error sending invitation email to ${email}:`, error);
      this.logger.error(`Error details:`, error?.message || error);
      this.logger.error(`Full error:`, JSON.stringify(error, null, 2));
      throw error;
    }
  }

  /**
   * Send project invitation email
   */
  async sendProjectInvitation(
    email: string,
    projectName: string,
    inviterName: string,
    invitationLink: string,
  ): Promise<void> {
    const subject = `Invitation to join project ${projectName}`;
    const html = this.getProjectInvitationEmailTemplate(projectName, inviterName, invitationLink);

    try {
      if (this.emailProvider === 'resend') {
        await this.sendViaResend(email, subject, html);
      } else {
        await this.sendViaSMTP(email, subject, html);
      }
      this.logger.log(`✅ Project invitation email sent successfully to ${email}`);
    } catch (error: any) {
      this.logger.error(`❌ Error sending project invitation email to ${email}:`, error);
      this.logger.error(`Error details:`, error?.message || error);
      this.logger.error(`Full error:`, JSON.stringify(error, null, 2));
      throw error;
    }
  }

  private async sendViaSMTP(to: string, subject: string, html: string): Promise<void> {
    try {
      const result = await this.mailerService.sendMail({
        to,
        subject,
        html,
      });
      this.logger.debug(`SMTP email sent successfully. MessageId: ${result?.messageId || 'N/A'}`);
    } catch (error: any) {
      this.logger.error(`SMTP send failed for ${to}:`, error?.message || error);
      this.logger.error(`Full error:`, JSON.stringify(error, null, 2));
      
      // Check for specific Mailtrap limit error
      if (error?.response?.includes('email limit is reached') || 
          error?.message?.includes('email limit is reached')) {
        const friendlyError = new Error(
          'Email service limit reached. Please upgrade your Mailtrap plan or switch to a different email provider (Resend, Gmail, etc.). ' +
          'For development, you can check the console logs for the OTP code.'
        );
        friendlyError.name = 'EmailLimitError';
        throw friendlyError;
      }
      
      throw error;
    }
  }

  private async sendViaResend(to: string, subject: string, html: string): Promise<void> {
    if (!this.resend) {
      throw new Error('Resend client not initialized');
    }

    const from = this.configService.get('EMAIL_FROM') || 'onboarding@resend.dev';
    
    await this.resend.emails.send({
      from,
      to,
      subject,
      html,
    });
  }

  private getOTPEmailTemplate(otp: string, purpose: string): string {
    const purposeText = purpose === 'email_verification' 
      ? 'verify your email address' 
      : 'complete your request';
    
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Verification Code</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0;">Verification Code</h1>
          </div>
          <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
            <p style="font-size: 16px;">Hello,</p>
            <p style="font-size: 16px;">Use the code below to ${purposeText}:</p>
            <div style="background: white; border: 2px dashed #667eea; border-radius: 8px; padding: 20px; text-align: center; margin: 20px 0;">
              <h2 style="color: #667eea; font-size: 32px; letter-spacing: 8px; margin: 0;">${otp}</h2>
            </div>
            <p style="font-size: 14px; color: #666;">This code will expire in 10 minutes.</p>
            <p style="font-size: 14px; color: #666;">If you didn't request this code, please ignore this email.</p>
            <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
            <p style="font-size: 12px; color: #999; text-align: center;">This is an automated message, please do not reply.</p>
          </div>
        </body>
      </html>
    `;
  }

  private getInvitationEmailTemplate(workspaceName: string, inviterName: string, invitationLink: string): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Workspace Invitation</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0;">Workspace Invitation</h1>
          </div>
          <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
            <p style="font-size: 16px;">Hello,</p>
            <p style="font-size: 16px;"><strong>${inviterName}</strong> has invited you to join the workspace <strong>${workspaceName}</strong>.</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${invitationLink}" style="background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">Accept Invitation</a>
            </div>
            <p style="font-size: 14px; color: #666;">Or copy and paste this link into your browser:</p>
            <p style="font-size: 12px; color: #999; word-break: break-all;">${invitationLink}</p>
            <p style="font-size: 14px; color: #666;">This invitation will expire in 24 hours.</p>
            <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
            <p style="font-size: 12px; color: #999; text-align: center;">This is an automated message, please do not reply.</p>
          </div>
        </body>
      </html>
    `;
  }

  private getProjectInvitationEmailTemplate(projectName: string, inviterName: string, invitationLink: string): string {
    const acceptLink = `${invitationLink}&action=accept`;
    const declineLink = `${invitationLink}&action=decline`;
    
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Project Invitation</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden; background: white;">
            <!-- Header with logo area -->
            <div style="padding: 20px; border-bottom: 1px solid #e0e0e0;">
              <div style="display: flex; align-items: center; gap: 10px;">
                <div style="width: 24px; height: 24px; background: #667eea; border-radius: 4px; display: flex; align-items: center; justify-content: center;">
                  <span style="color: white; font-size: 16px;">▶</span>
                </div>
                <span style="font-size: 18px; font-weight: 600; color: #333;">bordio.</span>
              </div>
            </div>
            
            <!-- Main content -->
            <div style="padding: 30px;">
              <p style="font-size: 16px; color: #333; margin: 0 0 20px 0;">
                <strong>${inviterName}</strong> has invited you to join the project <strong>${projectName}</strong> at Bordio.
              </p>
              
              <p style="font-size: 14px; color: #666; margin: 0 0 30px 0;">
                Press the button below to accept or decline this invitation.
              </p>
              
              <!-- Action buttons -->
              <div style="display: flex; gap: 15px; margin-bottom: 30px;">
                <a href="${acceptLink}" style="flex: 1; background: #667eea; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; text-align: center; font-weight: bold; display: inline-block;">
                  Accept
                </a>
                <a href="${declineLink}" style="flex: 1; background: #f5f5f5; color: #333; padding: 12px 24px; text-decoration: none; border-radius: 6px; text-align: center; font-weight: bold; display: inline-block; border: 1px solid #e0e0e0;">
                  Decline
                </a>
              </div>
              
              <!-- Spam warning -->
              <p style="font-size: 12px; color: #999; margin: 20px 0 0 0; padding-top: 20px; border-top: 1px solid #e0e0e0;">
                P.S. If you think it is Spam, you can <a href="${declineLink}&block=true" style="color: #667eea; text-decoration: none;">block all invites from this user</a> and never receive them again.
              </p>
            </div>
          </div>
          
          <p style="font-size: 12px; color: #999; text-align: center; margin-top: 20px;">
            This invitation will expire in 24 hours.
          </p>
        </body>
      </html>
    `;
  }
}

