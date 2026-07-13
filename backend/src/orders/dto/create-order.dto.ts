import { IsString, IsOptional, IsNumber } from 'class-validator';

export class CreateOrderDto {
  @IsString()
  activityId: string;

  @IsOptional()
  @IsString()
  channel?: 'WECHAT' | 'ALIPAY' = 'WECHAT';
}
