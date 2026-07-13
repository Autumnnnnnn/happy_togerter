import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { profile: true },
    });
    if (!user) throw new NotFoundException('用户不存在');
    return this.sanitize(user);
  }

  async updateProfile(userId: string, data: { nickname?: string; avatar?: string; bio?: string; tags?: string[] }) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        profile: {
          upsert: {
            create: data,
            update: data,
          },
        },
      },
      include: { profile: true },
    });
    return this.sanitize(user);
  }

  async getCreatedActivities(userId: string, page = 1, limit = 20) {
    const offset = (page - 1) * limit;
    const activities = await this.prisma.activity.findMany({
      where: { creatorId: userId },
      orderBy: { createdAt: 'desc' },
      skip: offset,
      take: limit,
      include: { creator: { include: { profile: true } } },
    });
    const total = await this.prisma.activity.count({ where: { creatorId: userId } });
    return { activities, total, page, limit };
  }

  async getJoinedActivities(userId: string, page = 1, limit = 20) {
    const offset = (page - 1) * limit;
    const joins = await this.prisma.activityJoin.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      skip: offset,
      take: limit,
      include: {
        activity: {
          include: { creator: { include: { profile: true } } },
        },
      },
    });
    const total = await this.prisma.activityJoin.count({ where: { userId } });
    return {
      joins: joins.map((j) => ({
        ...j,
        activity: j.activity,
      })),
      total,
      page,
      limit,
    };
  }

  private sanitize(user: any) {
    const { passwordHash, ...rest } = user;
    return rest;
  }
}
