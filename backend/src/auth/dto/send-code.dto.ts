import { IsMobilePhone, IsString, Length, IsOptional } from 'class-validator';

export class SendCodeDto {
  @IsMobilePhone('zh-CN')
  phone: string;

  @IsOptional()
  @IsString()
  captchaToken?: string;
}
