import { Body, Controller, Headers, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PaymentsService } from './payments.service';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('wechat/prepay')
  @UseGuards(JwtAuthGuard)
  async wechatPrepay(
    @CurrentUser('userId') userId: string,
    @CurrentUser('openid') openid: string,
    @Body() body: { orderId: string },
  ) {
    return this.paymentsService.createWechatPayOrder(body.orderId, userId, openid);
  }

  @Post('wechat/callback')
  async wechatCallback(@Body() body: any, @Headers() headers: Record<string, string>) {
    const rawBody = JSON.stringify(body);
    const result = await this.paymentsService.handleWechatCallback(rawBody, headers);

    if (result.success) {
      return { code: 'SUCCESS', message: '成功' };
    } else {
      return { code: 'FAIL', message: result.message };
    }
  }
}