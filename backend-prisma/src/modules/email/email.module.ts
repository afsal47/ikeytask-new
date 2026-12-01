import { Module } from '@nestjs/common';
import { MailerModule } from '@nestjs-modules/mailer';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { EmailService } from './email.service';

@Module({
  imports: [
    MailerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const emailProvider = configService.get('EMAIL_PROVIDER') || 'smtp';
        
        // If using Resend, we still need to configure MailerModule but it won't be used
        // This prevents errors if someone tries to use SMTP methods
        if (emailProvider === 'resend') {
          return {
            transport: {
              host: 'smtp.resend.com',
              port: 465,
              secure: true,
              auth: {
                user: 'resend',
                pass: 'resend',
              },
            },
            defaults: {
              from: configService.get('EMAIL_FROM') || 'onboarding@resend.dev',
            },
          };
        }

        // SMTP configuration (for Gmail, Hostinger, Brevo, etc.)
        return {
          transport: {
            host: configService.get('EMAIL_HOST') || 'smtp.gmail.com',
            port: parseInt(configService.get('EMAIL_PORT') || '587', 10),
            secure: configService.get('EMAIL_SECURE') === 'true' || false, // true for 465, false for other ports
            auth: {
              user: configService.get('EMAIL_USER'),
              pass: configService.get('EMAIL_PASSWORD'),
            },
          },
          defaults: {
            from: configService.get('EMAIL_FROM'),
          },
        };
      },
    }),
  ],
  providers: [EmailService],
  exports: [EmailService],
})
export class EmailModule {}

