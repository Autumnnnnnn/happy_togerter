import { Body, Controller, Get, ParseIntPipe, Put, Query, UseGuards } from '@nestjs/common';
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

  @Get('activities')
  @UseGuards(JwtAuthGuard)
  async getActivities(@CurrentUser('userId') userId: string) {
    const [created, joined] = await Promise.all([
      this.usersService.getCreatedActivities(userId, 1, 100),
      this.usersService.getJoinedActivities(userId, 1, 100),
    ]);
    return {
      created: created.activities,
      joined: joined.joins.map((j) => j.activity),
    };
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
    @Query('page', ParseIntPipe) page = 1,
    @Query('limit', ParseIntPipe) limit = 20,
  ) {
    return this.usersService.getCreatedActivities(userId, page, limit);
  }

  @Get('me/activities/joined')
  @UseGuards(JwtAuthGuard)
  async getJoinedActivities(
    @CurrentUser('userId') userId: string,
    @Query('page', ParseIntPipe) page = 1,
    @Query('limit', ParseIntPipe) limit = 20,
  ) {
    return this.usersService.getJoinedActivities(userId, page, limit);
  }
}
