import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import { PrismaService } from '../prisma/prisma.service';
import { OrderStatus, PaymentStatus } from '@prisma/client';

let Wechatpay: any;
try {
  Wechatpay = require('wechatpay-node-v3').Wechatpay;
} catch {
  Wechatpay = null;
}

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private wechatpay: any = null;
  private isConfigured = false;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    this.initializeWechatpay();
  }

  private initializeWechatpay() {
    try {
      const appid = this.config.get<string>('WECHAT_APPID');
      const mchid = this.config.get<string>('WECHAT_MCHID');
      const apiV3Key = this.config.get<string>('WECHAT_APIV3_KEY');
      const privateKeyPath = this.config.get<string>('WECHAT_PRIVATE_KEY_PATH');

      if (!appid || !mchid || !apiV3Key) {
        this.logger.warn('微信支付配置不完整，将使用模拟支付');
        return;
      }

      if (!privateKeyPath || !fs.existsSync(privateKeyPath)) {
        this.logger.warn('微信支付私钥文件不存在，将使用模拟支付');
        return;
      }

      const privateKey = fs.readFileSync(privateKeyPath, 'utf8');

      this.wechatpay = new Wechatpay({
        appid,
        mchid,
        privateKey,
        apiV3Key,
      });

      this.isConfigured = true;
      this.logger.log('微信支付初始化成功');
    } catch (error) {
      this.logger.error('微信支付初始化失败:', error.message);
    }
  }

  async createWechatPayOrder(orderId: string, userId: string, openid: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId, userId },
      include: { activity: true },
    });

    if (!order) {
      throw new BadRequestException('订单不存在');
    }

    if (order.status !== OrderStatus.PENDING) {
      throw new BadRequestException('订单状态不允许支付');
    }

    if (!openid) {
      throw new BadRequestException('用户未绑定微信，无法支付');
    }

    if (!this.isConfigured || !this.wechatpay) {
      return this.buildMockPrepay(order.orderNo, order.amount.toNumber());
    }

    try {
      const result = await this.wechatpay.transactions_jsapi({
        body: `组局活动：${order.activity?.title || '活动预付款'}`,
        out_trade_no: order.orderNo,
        total: Math.round(order.amount.toNumber() * 100),
        spbill_create_ip: '127.0.0.1',
        notify_url: `${this.config.get<string>('API_BASE_URL', 'http://localhost:3000')}/api/payments/wechat/callback`,
        payer: { openid },
      });

      if (!result.prepay_id) {
        throw new BadRequestException('微信支付下单失败');
      }

      return this.buildWechatPayParams(result.prepay_id);
    } catch (error) {
      this.logger.error('微信支付下单失败:', error.message);
      throw new BadRequestException(`支付下单失败: ${error.message}`);
    }
  }

  private buildWechatPayParams(prepayId: string) {
    const appid = this.config.get<string>('WECHAT_APPID') || '';
    const privateKeyPath = this.config.get<string>('WECHAT_PRIVATE_KEY_PATH') || '';

    const params: Record<string, string> = {
      appId: appid,
      timeStamp: Math.floor(Date.now() / 1000).toString(),
      nonceStr: this.generateNonceStr(),
      package: `prepay_id=${prepayId}`,
      signType: 'RSA',
    };

    const signStr = this.buildSignString(params);
    const privateKey = fs.readFileSync(privateKeyPath, 'utf8');
    const sign = this.rsaSign(signStr, privateKey);

    return {
      ...params,
      paySign: sign,
      mock: false,
    };
  }

  private buildMockPrepay(orderNo: string, amount: number) {
    return {
      appId: this.config.get<string>('WECHAT_APPID', ''),
      timeStamp: Math.floor(Date.now() / 1000).toString(),
      nonceStr: this.generateNonceStr(),
      package: 'prepay_id=mock_prepay_id',
      signType: 'RSA',
      paySign: 'mock_pay_sign',
      mock: true,
      orderNo,
      amount,
      message: '微信支付配置不完整，使用模拟支付',
    };
  }

  private generateNonceStr() {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  }

  private buildSignString(params: Record<string, string>) {
    return Object.keys(params)
      .sort()
      .map((key) => `${key}=${params[key]}`)
      .join('\n');
  }

  private rsaSign(str: string, privateKey: string) {
    const crypto = require('crypto');
    const sign = crypto.createSign('RSA-SHA256');
    sign.update(str);
    return sign.sign(privateKey, 'base64');
  }

  async handleWechatCallback(rawBody: string, headers: Record<string, string>) {
    if (!this.isConfigured || !this.wechatpay) {
      return { success: false, message: '微信支付未配置' };
    }

    try {
      const isValid = this.wechatpay.verifySign({ headers, body: rawBody });
      if (!isValid) {
        this.logger.warn('微信支付回调签名验证失败');
        return { success: false, message: '签名验证失败' };
      }

      const body = JSON.parse(rawBody);
      const { resource } = body;

      if (!resource) {
        return { success: false, message: '缺少resource字段' };
      }

      const decrypted = this.wechatpay.decryptCiphertext({
        ciphertext: resource.ciphertext,
        associatedData: resource.associated_data,
        nonce: resource.nonce,
      });

      const result = JSON.parse(decrypted);
      const { out_trade_no, transaction_id, trade_state } = result;

      this.logger.log(`微信支付回调: out_trade_no=${out_trade_no}, trade_state=${trade_state}`);

      const order = await this.prisma.order.findUnique({ where: { orderNo: out_trade_no } });
      if (!order || order.status !== OrderStatus.PENDING) {
        return { success: true, message: '订单状态无需更新' };
      }

      if (trade_state === 'SUCCESS') {
        await this.prisma.$transaction(async (tx) => {
          await tx.order.update({
            where: { id: order.id },
            data: { status: OrderStatus.PAID, paidAt: new Date() },
          });
          await tx.payment.updateMany({
            where: { orderId: order.id },
            data: { status: PaymentStatus.SUCCESS, channelTradeNo: transaction_id, paidAt: new Date() },
          });
        });
      } else {
        await this.prisma.payment.updateMany({
          where: { orderId: order.id },
          data: { status: PaymentStatus.FAILED },
        });
      }

      return { success: true };
    } catch (error) {
      this.logger.error('微信支付回调处理失败:', error.message);
      return { success: false, message: error.message };
    }
  }

  isWechatConfigured() {
    return this.isConfigured;
  }
}