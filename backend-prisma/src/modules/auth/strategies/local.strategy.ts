import { Strategy } from 'passport-local';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthService } from '../auth.service';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(private authService: AuthService) {
    super({
      usernameField: 'usernameOrEmail',
      passwordField: 'password',
      passReqToCallback: true,
    });
  }

  async validate(req: any, usernameOrEmail: string, password: string): Promise<any> {
    // Delegate to AuthService for login validation
    // This strategy is kept for potential future use with Passport guards
    const user = await this.authService.validateUserForLogin(usernameOrEmail, password);
    if (!user) {
      throw new UnauthorizedException('Invalid username/email or password');
    }
    return user;
  }
}
