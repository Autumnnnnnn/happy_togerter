import { Type } from 'class-transformer';
import { IsString, IsOptional, IsNumber, IsDate, IsArray, Min, Max } from 'class-validator';

export class CreateActivityDto {
  @IsString()
  type: string;

  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsDate()
  @Type(() => Date)
  startTime: Date;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  endTime?: Date;

  @IsString()
  address: string;

  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude: number;

  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude: number;

  @IsNumber()
  @Min(1)
  maxPeople: number;

  @IsOptional()
  @IsNumber()
  prepayAmount?: number;

  @IsOptional()
  @IsString()
  refundRule?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  cancelHoursBefore?: number;

  @IsOptional()
  @IsString()
  rules?: string;

  @IsOptional()
  @IsString()
  disclaimer?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  cover?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}
