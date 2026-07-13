import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { AuthService } from './auth.service';
import { BindPhoneDto } from './dto/bind-phone.dto';
import { LoginEmailDto } from './dto/login-email.dto';
import { LoginPhoneDto } from './dto/login-phone.dto';
import { LoginWechatDto } from './dto/login-wechat.dto';
import { RegisterEmailDto } from './dto/register-email.dto';
import { SendCodeDto } from './dto/send-code.dto';
import { SendEmailCodeDto, ResetPasswordDto } from './dto/reset-password.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('code')
  async sendCode(@Body() dto: SendCodeDto) {
    return this.authService.sendCode(dto.phone);
  }

  @Post('email-code')
  async sendEmailCode(@Body() dto: SendEmailCodeDto) {
    return this.authService.sendEmailCode(dto.email);
  }

  @Post('reset-password')
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto.email, dto.code, dto.newPassword);
  }

  @Post('login/phone')
  async loginPhone(@Body() dto: LoginPhoneDto) {
    return this.authService.loginOrRegister(dto);
  }

  @Post('register/email')
  async registerEmail(@Body() dto: RegisterEmailDto) {
    return this.authService.registerEmail(dto);
  }

  @Post('login/email')
  async loginEmail(@Body() dto: LoginEmailDto) {
    return this.authService.loginEmail(dto);
  }

  @Post('login/wechat')
  async loginWechat(@Body() dto: LoginWechatDto) {
    return this.authService.loginWechat(dto);
  }

  @Post('login/guest')
  async loginGuest() {
    return this.authService.guestLogin();
  }

  @Post('bind-phone')
  @UseGuards(JwtAuthGuard)
  async bindPhone(@CurrentUser('sub') userId: string, @Body() dto: BindPhoneDto) {
    return this.authService.bindPhone(userId, dto);
  }

  @Post('refresh')
  async refresh(@Body('refreshToken') refreshToken: string) {
    return this.authService.refresh(refreshToken);
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  async logout(@CurrentUser('sub') userId: string) {
    await this.authService.logout(userId);
    return { success: true };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async me(@CurrentUser() user: any) {
    return user;
  }
}
