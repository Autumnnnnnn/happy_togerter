import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { WalletService } from './wallets.service';
import { PrismaService } from '../prisma/prisma.service';

@Controller('wallets')
@UseGuards(JwtAuthGuard)
export class WalletsController {
  constructor(
    private readonly walletService: WalletService,
    private readonly prisma: PrismaService,
  ) {}

  @Get('balance')
  async getBalance(@CurrentUser('userId') userId: string) {
    const wallet = await this.walletService.findOrCreate(userId);
    return {
      balance: wallet.balance,
      frozen: wallet.frozen,
    };
  }

  @Get('transactions')
  async getTransactions(
    @CurrentUser('userId') userId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('type') type?: string,
  ) {
    const offset = (page - 1) * limit;

    const where: any = { userId };
    if (type) {
      where.type = type;
    }

    const transactions = await this.prisma.walletTransaction.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: offset,
      take: limit,
    });

    const total = await this.prisma.walletTransaction.count({ where });

    return {
      transactions,
      total,
      page,
      limit,
    };
  }
}