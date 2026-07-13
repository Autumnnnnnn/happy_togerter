import { Injectable } from '@nestjs/common';
import { Prisma, TransactionType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WalletService {
  constructor(private readonly prisma: PrismaService) {}

  async findOrCreate(userId: string) {
    let wallet = await this.prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) {
      wallet = await this.prisma.wallet.create({ data: { userId, balance: new Prisma.Decimal(0) } });
    }
    return wallet;
  }

  async record(
    txClient: PrismaService,
    userId: string,
    amount: Prisma.Decimal,
    type: TransactionType,
    referenceId: string,
    remark?: string,
  ) {
    const tx = txClient ?? this.prisma;
    const wallet = await this.findOrCreateWithClient(tx as any, userId);
    const newBalance = wallet.balance.plus(amount);

    await (tx as any).wallet.update({
      where: { id: wallet.id },
      data: { balance: newBalance },
    });

    await (tx as any).walletTransaction.create({
      data: {
        walletId: wallet.id,
        userId,
        type,
        amount,
        balance: newBalance,
        referenceId,
        remark,
      },
    });

    return newBalance;
  }

  private async findOrCreateWithClient(tx: any, userId: string) {
    const wallet = await tx.wallet.findUnique({ where: { userId } });
    if (wallet) return wallet;
    return tx.wallet.create({ data: { userId, balance: new Prisma.Decimal(0) } });
  }
}
