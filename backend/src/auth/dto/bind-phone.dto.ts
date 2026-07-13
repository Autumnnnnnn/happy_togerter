import { IsMobilePhone, IsString, Length } from 'class-validator';

export class BindPhoneDto {
  @IsMobilePhone('zh-CN')
  phone: string;

  @IsString()
  @Length(4, 6)
  code: string;
}
