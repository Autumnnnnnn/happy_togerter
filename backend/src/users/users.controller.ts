import { Body, Controller, Get, Put, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async me(@CurrentUser('userId') userId: string) {
    return this.usersService.findById(userId);
  }

  @Put('me')
  @UseGuards(JwtAuthGuard)
  async updateMe(
    @CurrentUser('userId') userId: string,
    @Body() body: { nickname?: string; avatar?: string; bio?: string; tags?: string[] },
  ) {
    return this.usersService.updateProfile(userId, body);
  }

  @Get('me/activities/created')
  @UseGuards(JwtAuthGuard)
  async getCreatedActivities(
    @CurrentUser('userId') userId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    return this.usersService.getCreatedActivities(userId, page, limit);
  }

  @Get('me/activities/joined')
  @UseGuards(JwtAuthGuard)
  async getJoinedActivities(
    @CurrentUser('userId') userId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    return this.usersService.getJoinedActivities(userId, page, limit);
  }
}
