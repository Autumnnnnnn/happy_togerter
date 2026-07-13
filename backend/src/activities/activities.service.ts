import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ActivityStatus, JoinStatus, OrderStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateActivityDto } from './dto/create-activity.dto';
import { NearbyActivitiesDto } from './dto/nearby-activities.dto';
import { UpdateActivityDto } from './dto/update-activity.dto';

@Injectable()
export class ActivitiesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateActivityDto) {
    const prepayAmount = dto.prepayAmount ?? 0;
    const cancelHoursBefore = dto.cancelHoursBefore ?? 2;
    const tags = dto.tags ? `{${dto.tags.join(',')}}` : '{}';
    const [row] = await this.prisma.$queryRaw<any[]>`
      INSERT INTO "activities" (
        "id", "creatorId", "type", "title", "description", "startTime", "endTime",
        "address", "latitude", "longitude", "location", "maxPeople", "prepayAmount",
        "refundRule", "cancelHoursBefore", "rules", "disclaimer", "notes", "cover",
        "status", "tags", "createdAt", "updatedAt"
      ) VALUES (
        gen_random_uuid(), ${userId}, ${dto.type}, ${dto.title}, ${dto.description ?? null},
        ${dto.startTime}, ${dto.endTime ?? null}, ${dto.address}, ${dto.latitude}, ${dto.longitude},
        ST_SetSRID(ST_MakePoint(${dto.longitude}, ${dto.latitude}), 4326)::geography,
        ${dto.maxPeople}, ${prepayAmount}, ${dto.refundRule ?? null}, ${cancelHoursBefore},
        ${dto.rules ?? null}, ${dto.disclaimer ?? null}, ${dto.notes ?? null}, ${dto.cover ?? null},
        'OPEN', ${tags}::text[], NOW(), NOW()
      )
      RETURNING *
    `;
    return row;
  }

  async findNearby(dto: NearbyActivitiesDto) {
    const { lat, lng, radius = 5000, type, page = 1, limit = 20 } = dto;
    const offset = (page - 1) * limit;

    const typeFilter = type ? Prisma.sql`AND "type" = ${type}` : Prisma.empty;

    const rows = await this.prisma.$queryRaw<any[]>`
      SELECT *, ST_Distance(
        location::geography,
        ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography
      ) AS distance
      FROM "activities"
      WHERE status = 'OPEN'
        AND ST_DWithin(
          location::geography,
          ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
          ${radius}
        )
        ${typeFilter}
      ORDER BY distance ASC
      LIMIT ${limit} OFFSET ${offset}
    `;

    return rows;
  }

  async findOne(id: string) {
    const activity = await this.prisma.activity.findUnique({
      where: { id },
      include: { creator: { include: { profile: true } }, joins: { include: { user: { include: { profile: true } } } } },
    });
    if (!activity) throw new NotFoundException('组局不存在');
    await this.prisma.activity.update({ where: { id }, data: { viewCount: { increment: 1 } } });
    return activity;
  }

  async update(userId: string, id: string, dto: UpdateActivityDto) {
    const activity = await this.prisma.activity.findUnique({ where: { id } });
    if (!activity) throw new NotFoundException('组局不存在');
    if (activity.creatorId !== userId) throw new ForbiddenException('无权修改');

    const data: Prisma.ActivityUpdateInput = { ...dto };
    if (dto.prepayAmount !== undefined) {
      data.prepayAmount = new Prisma.Decimal(dto.prepayAmount);
    }

    return this.prisma.activity.update({ where: { id }, data });
  }

  async remove(userId: string, id: string) {
    const activity = await this.prisma.activity.findUnique({ where: { id } });
    if (!activity) throw new NotFoundException('组局不存在');
    if (activity.creatorId !== userId) throw new ForbiddenException('无权删除');
    return this.prisma.activity.update({ where: { id }, data: { status: ActivityStatus.CANCELLED } });
  }

  async join(userId: string, activityId: string) {
    const activity = await this.prisma.activity.findUnique({ where: { id: activityId } });
    if (!activity) throw new NotFoundException('组局不存在');
    if (activity.status !== ActivityStatus.OPEN) throw new BadRequestException('组局不可报名');
    if (activity.currentPeople >= activity.maxPeople) throw new BadRequestException('人数已满');

    try {
      await this.prisma.activityJoin.create({
        data: { activityId, userId, status: JoinStatus.PENDING },
      });
      await this.prisma.activity.update({
        where: { id: activityId },
        data: { currentPeople: { increment: 1 } },
      });
      return { success: true };
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new BadRequestException('已报名');
      }
      throw e;
    }
  }

  async leave(userId: string, activityId: string) {
    const activity = await this.prisma.activity.findUnique({ where: { id: activityId } });
    if (!activity) throw new NotFoundException('活动不存在');

    const join = await this.prisma.activityJoin.findUnique({
      where: { activityId_userId: { activityId, userId } },
    });
    if (!join) throw new BadRequestException('未报名');

    const now = new Date();
    const startTime = new Date(activity.startTime);
    const hoursBefore = (startTime.getTime() - now.getTime()) / (1000 * 60 * 60);

    if (hoursBefore < activity.cancelHoursBefore) {
      throw new BadRequestException(`活动开始前${activity.cancelHoursBefore}小时内不可取消`);
    }

    await this.prisma.activityJoin.update({
      where: { activityId_userId: { activityId, userId } },
      data: { status: JoinStatus.CANCELLED },
    });
    await this.prisma.activity.update({
      where: { id: activityId },
      data: { currentPeople: { decrement: 1 } },
    });

    if (activity.prepayAmount.toNumber() > 0) {
      const order = await this.prisma.order.findFirst({
        where: { userId, activityId, status: OrderStatus.PAID },
      });
      if (order) {
        await this.prisma.order.update({
          where: { id: order.id },
          data: { status: OrderStatus.REFUNDED, refundAmount: order.amount, refundedAt: now },
        });
      }
    }

    return { success: true };
  }

  async getParticipants(activityId: string, page = 1, limit = 20) {
    const offset = (page - 1) * limit;
    const activity = await this.prisma.activity.findUnique({ where: { id: activityId } });
    if (!activity) throw new NotFoundException('组局不存在');

    const joins = await this.prisma.activityJoin.findMany({
      where: { activityId },
      orderBy: { createdAt: 'asc' },
      skip: offset,
      take: limit,
      include: { user: { include: { profile: true } } },
    });

    const total = await this.prisma.activityJoin.count({ where: { activityId } });

    return { participants: joins, total, page, limit };
  }

  async findAll(type?: string, status?: string, page = 1, limit = 20) {
    const offset = (page - 1) * limit;

    const where: any = {};
    if (type) where.type = type;
    if (status) where.status = status;

    const activities = await this.prisma.activity.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: offset,
      take: limit,
      include: { creator: { include: { profile: true } } },
    });

    const total = await this.prisma.activity.count({ where });

    return { activities, total, page, limit };
  }

  async favorite(userId: string, activityId: string) {
    const activity = await this.prisma.activity.findUnique({ where: { id: activityId } });
    if (!activity) throw new NotFoundException('活动不存在');

    try {
      await this.prisma.favorite.create({
        data: { userId, activityId },
      });
      return { success: true, favorited: true };
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        await this.prisma.favorite.delete({
          where: { userId_activityId: { userId, activityId } },
        });
        return { success: true, favorited: false };
      }
      throw e;
    }
  }

  async getFavorites(userId: string, page = 1, limit = 20) {
    const offset = (page - 1) * limit;

    const favorites = await this.prisma.favorite.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      skip: offset,
      take: limit,
      include: { activity: { include: { creator: { include: { profile: true } } } } },
    });

    const total = await this.prisma.favorite.count({ where: { userId } });

    return { favorites: favorites.map((f) => f.activity), total, page, limit };
  }

  async isFavorited(userId: string, activityId: string) {
    const favorite = await this.prisma.favorite.findUnique({
      where: { userId_activityId: { userId, activityId } },
    });
    return { isFavorited: !!favorite };
  }
}
