import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ActivitiesService } from './activities.service';
import { CreateActivityDto } from './dto/create-activity.dto';
import { NearbyActivitiesDto } from './dto/nearby-activities.dto';
import { UpdateActivityDto } from './dto/update-activity.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@Controller('activities')
export class ActivitiesController {
  constructor(private readonly activitiesService: ActivitiesService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(@CurrentUser('userId') userId: string, @Body() dto: CreateActivityDto) {
    return this.activitiesService.create(userId, dto);
  }

  @Get()
  async findAll(
    @Query('type') type?: string,
    @Query('status') status?: string,
    @Query('page', ParseIntPipe) page = 1,
    @Query('limit', ParseIntPipe) limit = 20,
  ) {
    return this.activitiesService.findAll(type, status, page, limit);
  }

  @Get('nearby')
  async nearby(@Query() dto: NearbyActivitiesDto) {
    return this.activitiesService.findNearby(dto);
  }

  @Get('favorites')
  @UseGuards(JwtAuthGuard)
  async getFavorites(
    @CurrentUser('userId') userId: string,
    @Query('page', ParseIntPipe) page = 1,
    @Query('limit', ParseIntPipe) limit = 20,
  ) {
    return this.activitiesService.getFavorites(userId, page, limit);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.activitiesService.findOne(id);
  }

  @Get(':id/participants')
  async getParticipants(
    @Param('id') id: string,
    @Query('page', ParseIntPipe) page = 1,
    @Query('limit', ParseIntPipe) limit = 20,
  ) {
    return this.activitiesService.getParticipants(id, page, limit);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  async update(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateActivityDto,
  ) {
    return this.activitiesService.update(userId, id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async remove(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return this.activitiesService.remove(userId, id);
  }

  @Post(':id/join')
  @UseGuards(JwtAuthGuard)
  async join(@CurrentUser('userId') userId: string, @Param('id') activityId: string) {
    return this.activitiesService.join(userId, activityId);
  }

  @Post(':id/leave')
  @UseGuards(JwtAuthGuard)
  async leave(@CurrentUser('userId') userId: string, @Param('id') activityId: string) {
    return this.activitiesService.leave(userId, activityId);
  }

  @Post(':id/favorite')
  @UseGuards(JwtAuthGuard)
  async favorite(@CurrentUser('userId') userId: string, @Param('id') activityId: string) {
    return this.activitiesService.favorite(userId, activityId);
  }

  @Get(':id/is-favorited')
  @UseGuards(JwtAuthGuard)
  async isFavorited(@CurrentUser('userId') userId: string, @Param('id') activityId: string) {
    return this.activitiesService.isFavorited(userId, activityId);
  }

}
