import { IsOptional, IsString } from 'class-validator';

export class LoginWechatDto {
  @IsString()
  code: string;

  @IsOptional()
  @IsString()
  inviteCode?: string;
}
