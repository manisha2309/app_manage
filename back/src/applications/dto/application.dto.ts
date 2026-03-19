import { IsString, IsEmail, IsNotEmpty, IsOptional, IsInt, IsEnum, IsObject } from 'class-validator';
import { ApplicationStatus, ApplicationFlag } from '@prisma/client';

export class CreateApplicantDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsEmail()
  email: string;

  @IsString()
  @IsNotEmpty()
  phone: string;

  @IsString()
  @IsOptional()
  linkedinUrl?: string;

  @IsString()
  @IsOptional()
  photoUrl?: string;

  @IsString()
  @IsNotEmpty()
  resumeUrl: string;
}

export class CreateApplicationDto {
  @IsString()
  @IsNotEmpty()
  jobId: string;

  @IsString()
  @IsNotEmpty()
  applicantName: string;

  @IsEmail()
  applicantEmail: string;

  @IsString()
  @IsNotEmpty()
  phone: string;

  @IsString()
  @IsNotEmpty()
  resumeUrl: string;

  @IsString()
  @IsOptional()
  linkedinUrl?: string;

  @IsObject()
  @IsOptional()
  llmAnalysis?: any;

  @IsInt()
  @IsOptional()
  score?: number;

  @IsEnum(ApplicationStatus)
  @IsOptional()
  status?: ApplicationStatus;

  @IsEnum(ApplicationFlag)
  @IsOptional()
  flag?: ApplicationFlag;

  @IsString()
  @IsOptional()
  warningMessage?: string;
}

export class UpdateApplicationDto {
  @IsEnum(ApplicationStatus)
  @IsOptional()
  status?: ApplicationStatus;

  @IsObject()
  @IsOptional()
  llmAnalysis?: any;

  @IsInt()
  @IsOptional()
  score?: number;

  @IsEnum(ApplicationFlag)
  @IsOptional()
  flag?: ApplicationFlag;

  @IsString()
  @IsOptional()
  warningMessage?: string;
}
