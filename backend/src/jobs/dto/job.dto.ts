import { IsString, IsNotEmpty, IsOptional, IsBoolean, IsEnum, IsObject, IsArray } from 'class-validator';
import { JobType } from '@prisma/client';

export class CreateJobDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsNotEmpty()
  department: string;

  @IsString()
  @IsNotEmpty()
  location: string;

  @IsEnum(JobType)
  type: JobType;

  @IsString()
  @IsNotEmpty()
  shortDescription: string;

  @IsString()
  @IsNotEmpty()
  fullDescription: string;

  @IsObject()
  requirements: {
    skills: string[];
    experience: string;
    education: string;
  };

  @IsString()
  @IsOptional()
  ctcRange?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsString()
  @IsOptional()
  llmPrompt?: string;

  @IsObject()
  @IsOptional()
  scoringCriteria?: any;

  @IsString()
  @IsNotEmpty()
  createdById: string;
}

export class UpdateJobDto {
  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  department?: string;

  @IsString()
  @IsOptional()
  location?: string;

  @IsEnum(JobType)
  @IsOptional()
  type?: JobType;

  @IsString()
  @IsOptional()
  shortDescription?: string;

  @IsString()
  @IsOptional()
  fullDescription?: string;

  @IsObject()
  @IsOptional()
  requirements?: any;

  @IsString()
  @IsOptional()
  ctcRange?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsString()
  @IsOptional()
  llmPrompt?: string;

  @IsObject()
  @IsOptional()
  scoringCriteria?: any;
}
