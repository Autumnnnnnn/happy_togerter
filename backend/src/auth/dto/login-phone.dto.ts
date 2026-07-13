import { IsMobilePhone, IsString, Length, IsOptional } from 'class-validator';

export class LoginPhoneDto {
  @IsMobilePhone('zh-CN')
  phone: string;

  @IsString()
  @Length(4, 6)
  code: string;

  @IsOptional()
  @IsString()
  inviteCode?: string;
}
