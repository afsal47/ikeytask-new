import { IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class FirebaseTokenDto {
  @ApiProperty({ description: 'Firebase ID token from signInWithCustomToken' })
  @IsString()
  @IsNotEmpty()
  idToken: string;
}
