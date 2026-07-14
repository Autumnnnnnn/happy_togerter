import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ActivityStatus, OrderStatus, PaymentChannel, PaymentStatus, Prisma } from '@prisma/client';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { WalletService } from '../wallets/wallets.service';
import { CreateOrderDto } from './dto/create-order.dto';

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly walletService: WalletService,
  ) {}

  async create(userId: string, dto: CreateOrderDto) {
    const activity = await this.prisma.activity.findUnique({
      where: { id: dto.activityId },
    });
    if (!activity) throw new NotFoundException('组局不存在');
    if (activity.status !== ActivityStatus.OPEN) throw new BadRequestException('组局不可报名');
    if (activity.prepayAmount.lessThanOrEqualTo(0)) throw new BadRequestException('该活动无需预付款');

    const existing = await this.prisma.order.findFirst({
      where: { userId, activityId: dto.activityId, status: { in: [OrderStatus.PENDING, OrderStatus.PAID] } },
    });
    if (existing) throw new BadRequestException('已存在有效订单');

    const orderNo = `ORD${Date.now()}${crypto.randomInt(1000, 9999)}`;
    const order = await this.prisma.order.create({
      data: {
        orderNo,
        userId,
        activityId: dto.activityId,
        amount: activity.prepayAmount,
        status: OrderStatus.PENDING,
        payments: {
          create: {
            channel: (dto.channel as PaymentChannel) ?? PaymentChannel.WECHAT,
            amount: activity.prepayAmount,
            status: PaymentStatus.PENDING,
          },
        },
      },
    });

    return {
      order,
      prepay: this.buildMockPrepay(orderNo, activity.prepayAmount.toNumber(), dto.channel),
    };
  }

  async findByUser(userId: string, status?: string) {
    const where: Prisma.OrderWhereInput = { userId };

    if (status) {
      const statusMap: Record<string, OrderStatus> = {
        pending: OrderStatus.PENDING,
        confirmed: OrderStatus.PAID,
        cancelled: OrderStatus.CANCELLED,
        refunded: OrderStatus.REFUNDED,
        completed: OrderStatus.PAID,
      };
      const orderStatus = statusMap[status];
      if (orderStatus) {
        where.status = orderStatus;
      }
    }

    return this.prisma.order.findMany({
      where,
      include: { activity: true, payments: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(userId: string, orderId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, userId },
      include: { activity: true, payments: true },
    });
    if (!order) throw new NotFoundException('订单不存在');
    return order;
  }

  async handlePaymentCallback(orderNo: string, channelTradeNo: string, success: boolean) {
    const order = await this.prisma.order.findUnique({ where: { orderNo } });
    if (!order) throw new NotFoundException('订单不存在');
    if (order.status !== OrderStatus.PENDING) return order;

    if (!success) {
      await this.prisma.payment.updateMany({
        where: { orderId: order.id },
        data: { status: PaymentStatus.FAILED },
      });
      return order;
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: order.id },
        data: { status: OrderStatus.PAID, paidAt: new Date() },
      });
      await tx.payment.updateMany({
        where: { orderId: order.id },
        data: { status: PaymentStatus.SUCCESS, channelTradeNo, paidAt: new Date() },
      });
      await this.walletService.record(
        tx as any,
        order.userId,
        order.amount,
        'RECHARGE',
        order.id,
        '活动预付款入账',
      );
      return tx.order.findUnique({ where: { id: order.id }, include: { payments: true } });
    });
  }

  async cancel(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { payments: true },
    });
    if (!order) throw new NotFoundException('订单不存在');
    if (order.status !== OrderStatus.PENDING) throw new BadRequestException('订单状态不允许取消');

    return this.prisma.order.update({
      where: { id: orderId },
      data: { status: OrderStatus.CANCELLED },
      include: { payments: true },
    });
  }

  async refund(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { payments: true },
    });
    if (!order) throw new NotFoundException('订单不存在');
    if (order.status !== OrderStatus.PAID) throw new BadRequestException('订单未支付，无法退款');

    return this.prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: order.id },
        data: { status: OrderStatus.REFUNDED, refundedAt: new Date(), refundAmount: order.amount },
      });
      await this.walletService.record(
        tx as any,
        order.userId,
        order.amount.negated(),
        'REFUND',
        order.id,
        '活动取消退款',
      );
      return tx.order.findUnique({ where: { id: order.id }, include: { payments: true } });
    });
  }

  private buildMockPrepay(orderNo: string, amount: number, channel?: string) {
    // MVP 阶段返回模拟支付参数；生产环境需调用微信/支付宝 SDK
    return {
      orderNo,
      amount,
      channel: channel ?? 'WECHAT',
      mock: true,
      message: 'MVP 模拟支付，调用 /orders/mock-pay 可模拟支付成功',
    };
  }
}
