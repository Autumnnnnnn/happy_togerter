import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Prisma, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { firstValueFrom } from 'rxjs';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { HttpService } from '@nestjs/axios';
import { BindPhoneDto } from './dto/bind-phone.dto';
import { LoginEmailDto } from './dto/login-email.dto';
import { LoginPhoneDto } from './dto/login-phone.dto';
import { LoginWechatDto } from './dto/login-wechat.dto';
import { RegisterEmailDto } from './dto/register-email.dto';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

interface Code2SessionResponse {
  openid?: string;
  session_key?: string;
  unionid?: string;
  errcode?: number;
  errmsg?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly redis: RedisService,
    private readonly http: HttpService,
  ) {}

  async sendCode(phone: string): Promise<{ code: string }> {
    const code = this.generateCode();
    await this.redis.set(`sms:code:${phone}`, code, 300);
    return { code };
  }

  async sendEmailCode(email: string): Promise<{ code: string }> {
    const code = this.generateCode();
    await this.redis.set(`email:code:${email}`, code, 300);
    return { code };
  }

  async resetPassword(email: string, code: string, newPassword: string): Promise<{ success: boolean }> {
    const stored = await this.redis.get(`email:code:${email}`);
    if (!stored || stored !== code) {
      throw new BadRequestException('验证码错误或已过期');
    }
    await this.redis.del(`email:code:${email}`);

    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new BadRequestException('该邮箱未注册');
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    return { success: true };
  }

  async loginOrRegister(dto: LoginPhoneDto): Promise<{ user: any; tokens: TokenPair }> {
    await this.verifyCode(dto.phone, dto.code);

    let user = await this.prisma.user.findUnique({ where: { phone: dto.phone } });

    if (!user) {
      const data: Prisma.UserCreateInput = {
        phone: dto.phone,
        role: UserRole.USER,
      };

      if (dto.inviteCode) {
        await this.applyInviteCode(data, dto.inviteCode);
      }

      user = await this.prisma.user.create({ data });

      await this.prisma.profile.create({
        data: { userId: user.id, nickname: `用户${user.id.slice(-6)}` },
      });

      if (dto.inviteCode) {
        await this.recordInviteUsage(dto.inviteCode, user.id);
      }
    }

    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    const tokens = await this.generateTokens(user.id, user.role);
    return { user: this.sanitizeUser(user), tokens };
  }

  async registerEmail(dto: RegisterEmailDto): Promise<{ user: any; tokens: TokenPair }> {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new BadRequestException('邮箱已被注册');

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const data: Prisma.UserCreateInput = {
      email: dto.email,
      passwordHash,
      role: UserRole.USER,
    };

    if (dto.inviteCode) {
      await this.applyInviteCode(data, dto.inviteCode);
    }

    const user = await this.prisma.user.create({ data });
    await this.prisma.profile.create({
      data: { userId: user.id, nickname: `用户${user.id.slice(-6)}` },
    });

    if (dto.inviteCode) {
      await this.recordInviteUsage(dto.inviteCode, user.id);
    }

    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    const tokens = await this.generateTokens(user.id, user.role);
    return { user: this.sanitizeUser(user), tokens };
  }

  async loginEmail(dto: LoginEmailDto): Promise<{ user: any; tokens: TokenPair; isNew: boolean }> {
    let user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    let isNew = false;

    if (!user) {
      isNew = true;
      const passwordHash = await bcrypt.hash(dto.password, 10);
      const data: Prisma.UserCreateInput = {
        email: dto.email,
        passwordHash,
        role: UserRole.USER,
      };

      user = await this.prisma.user.create({ data });
      await this.prisma.profile.create({
        data: { userId: user.id, nickname: `用户${user.id.slice(-6)}` },
      });
    } else {
      if (!user.passwordHash) {
        const passwordHash = await bcrypt.hash(dto.password, 10);
        await this.prisma.user.update({
          where: { id: user.id },
          data: { passwordHash },
        });
      } else {
        const valid = await bcrypt.compare(dto.password, user.passwordHash);
        if (!valid) throw new UnauthorizedException('邮箱或密码错误');
      }
    }

    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    const tokens = await this.generateTokens(user.id, user.role);
    return { user: this.sanitizeUser(user), tokens, isNew };
  }

  async loginWechat(dto: LoginWechatDto): Promise<{ user: any; tokens: TokenPair; isNew: boolean }> {
    const appid = this.config.getOrThrow<string>('WECHAT_MINI_APPID');
    const secret = this.config.getOrThrow<string>('WECHAT_MINI_SECRET');

    try {
      const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${appid}&secret=${secret}&js_code=${dto.code}&grant_type=authorization_code`;
      const { data } = await firstValueFrom(this.http.get<Code2SessionResponse>(url));

      if (data.errcode) {
        throw new BadRequestException(`微信登录失败：${data.errmsg}`);
      }
      if (!data.openid) {
        throw new BadRequestException('微信登录未返回 openid');
      }

      let user = await this.prisma.user.findUnique({ where: { openid: data.openid } });
      let isNew = false;

      if (!user) {
        isNew = true;
        const createData: Prisma.UserCreateInput = {
          openid: data.openid,
          unionid: data.unionid,
          mpSessionKey: data.session_key,
          role: UserRole.USER,
        };

        if (dto.inviteCode) {
          await this.applyInviteCode(createData, dto.inviteCode);
        }

        user = await this.prisma.user.create({ data: createData });
        await this.prisma.profile.create({
          data: { userId: user.id, nickname: `微信用户${user.id.slice(-6)}` },
        });

        if (dto.inviteCode) {
          await this.recordInviteUsage(dto.inviteCode, user.id);
        }
      } else {
        await this.prisma.user.update({
          where: { id: user.id },
          data: { mpSessionKey: data.session_key, lastLoginAt: new Date() },
        });
      }

      const tokens = await this.generateTokens(user.id, user.role);
      return { user: this.sanitizeUser(user), tokens, isNew };
    } catch (e) {
      if (e instanceof BadRequestException) {
        throw e;
      }
      throw new BadRequestException('微信登录失败，请稍后重试');
    }
  }

  async guestLogin(): Promise<{ user: any; tokens: TokenPair }> {
    const guestId = `guest_${crypto.randomUUID()}`;
    const user = await this.prisma.user.create({
      data: {
        guestId,
        role: UserRole.GUEST,
        isGuest: true,
      },
    });
    const tokens = await this.generateTokens(user.id, user.role);
    return { user: this.sanitizeUser(user), tokens };
  }

  async bindPhone(userId: string, dto: BindPhoneDto): Promise<{ user: any; tokens: TokenPair }> {
    await this.verifyCode(dto.phone, dto.code);

    const existing = await this.prisma.user.findUnique({ where: { phone: dto.phone } });
    if (existing && existing.id !== userId) {
      throw new BadRequestException('手机号已被绑定');
    }

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        phone: dto.phone,
        isGuest: false,
        role: UserRole.USER,
      },
      include: { profile: true },
    });

    if (!user.profile) {
      await this.prisma.profile.create({
        data: { userId: user.id, nickname: `用户${user.id.slice(-6)}` },
      });
    }

    const tokens = await this.generateTokens(user.id, user.role);
    return { user: this.sanitizeUser(user), tokens };
  }

  async refresh(refreshToken: string): Promise<TokenPair> {
    try {
      const payload = this.jwt.verify(refreshToken, {
        secret: this.config.getOrThrow<string>('JWT_SECRET'),
      });
      const stored = await this.redis.get(`refresh:${payload.sub}`);
      if (stored !== refreshToken) {
        throw new UnauthorizedException('refresh token 已失效');
      }
      return this.generateTokens(payload.sub, payload.role);
    } catch {
      throw new UnauthorizedException('refresh token 无效');
    }
  }

  async logout(userId: string): Promise<void> {
    await this.redis.del(`refresh:${userId}`);
  }

  private async applyInviteCode(data: Prisma.UserCreateInput, code: string): Promise<void> {
    const inviteCode = await this.prisma.inviteCode.findUnique({ where: { code } });
    if (inviteCode && inviteCode.isActive && inviteCode.usedCount < inviteCode.maxUses) {
      data.invitedBy = { connect: { id: inviteCode.createdBy ?? undefined } };
    }
  }

  private async recordInviteUsage(code: string, inviteeId: string): Promise<void> {
    const inviteCode = await this.prisma.inviteCode.findUnique({ where: { code } });
    if (!inviteCode) return;
    await this.prisma.inviteCode.update({
      where: { code },
      data: { usedCount: { increment: 1 } },
    });
    await this.prisma.inviteRecord.create({
      data: {
        inviteCodeId: inviteCode.id,
        inviterId: inviteCode.createdBy ?? inviteeId,
        inviteeId,
      },
    });
  }

  private async verifyCode(phone: string, code: string): Promise<void> {
    const stored = await this.redis.get(`sms:code:${phone}`);
    if (!stored || stored !== code) {
      throw new BadRequestException('验证码错误或已过期');
    }
    await this.redis.del(`sms:code:${phone}`);
  }

  private async generateTokens(userId: string, role: UserRole): Promise<TokenPair> {
    const payload = { sub: userId, role };
    const secret = this.config.getOrThrow<string>('JWT_SECRET');
    const accessExpiresIn = this.config.get<string>('JWT_ACCESS_EXPIRES_IN', '15m') as `${number}m` | `${number}h` | `${number}d`;
    const refreshExpiresIn = this.config.get<string>('JWT_REFRESH_EXPIRES_IN', '7d') as `${number}m` | `${number}h` | `${number}d`;

    const accessToken = this.jwt.sign(payload, { secret, expiresIn: accessExpiresIn });
    const refreshToken = this.jwt.sign({ sub: userId, role }, { secret, expiresIn: refreshExpiresIn });
    await this.redis.set(`refresh:${userId}`, refreshToken, 7 * 24 * 60 * 60);
    return { accessToken, refreshToken };
  }

  private generateCode(): string {
    return Math.floor(1000 + Math.random() * 9000).toString();
  }

  private sanitizeUser(user: any) {
    const { passwordHash, ...rest } = user;
    return rest;
  }
}
