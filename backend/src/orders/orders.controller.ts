import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrdersService } from './orders.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(@CurrentUser('userId') userId: string, @Body() dto: CreateOrderDto) {
    return this.ordersService.create(userId, dto);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  async findByUser(@CurrentUser('userId') userId: string) {
    return this.ordersService.findByUser(userId);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async findOne(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return this.ordersService.findOne(userId, id);
  }

  @Post(':id/mock-pay')
  @UseGuards(JwtAuthGuard)
  async mockPay(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    const order = await this.ordersService.findOne(userId, id);
    return this.ordersService.handlePaymentCallback(order.orderNo, `MOCK${Date.now()}`, true);
  }

  @Post(':id/refund')
  @UseGuards(JwtAuthGuard)
  async refund(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    const order = await this.ordersService.findOne(userId, id);
    return this.ordersService.refund(order.id);
  }
}
