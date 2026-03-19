import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateApplicationDto, UpdateApplicationDto } from './dto/application.dto';

@Injectable()
export class ApplicationsService {
  constructor(private prisma: PrismaService) {}

  async create(createApplicationDto: CreateApplicationDto) {
    // First, create or find the applicant
    const applicant = await this.prisma.applicant.upsert({
      where: { email: createApplicationDto.applicantEmail },
      update: {
        name: createApplicationDto.applicantName,
        phone: createApplicationDto.phone,
        resumeUrl: createApplicationDto.resumeUrl,
        linkedinUrl: createApplicationDto.linkedinUrl,
      },
      create: {
        name: createApplicationDto.applicantName,
        email: createApplicationDto.applicantEmail,
        phone: createApplicationDto.phone,
        resumeUrl: createApplicationDto.resumeUrl,
        linkedinUrl: createApplicationDto.linkedinUrl,
      },
    });

    // Then create the application
    return this.prisma.application.create({
      data: {
        jobId: createApplicationDto.jobId,
        applicantId: applicant.id,
        status: createApplicationDto.status || 'SUBMITTED',
        llmAnalysis: createApplicationDto.llmAnalysis || null,
        score: createApplicationDto.score || null,
        flag: createApplicationDto.flag || 'PENDING',
        warningMessage: createApplicationDto.warningMessage || null,
      },
      include: {
        applicant: true,
        job: true,
      },
    });
  }

  async findAll() {
    return this.prisma.application.findMany({
      include: {
        applicant: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            resumeUrl: true,
            linkedinUrl: true,
          },
        },
        job: {
          select: {
            id: true,
            title: true,
            department: true,
            location: true,
          },
        },
        interviews: {
          select: {
            id: true,
            scheduledAt: true,
            status: true,
          },
        },
      },
      orderBy: {
        submittedAt: 'desc',
      },
    });
  }

  async findOne(id: string) {
    const application = await this.prisma.application.findUnique({
      where: { id },
      include: {
        applicant: true,
        job: true,
        interviews: true,
        feedback: true,
      },
    });

    if (!application) {
      throw new NotFoundException(`Application with ID ${id} not found`);
    }

    return application;
  }

  async update(id: string, updateApplicationDto: UpdateApplicationDto) {
    const application = await this.prisma.application.findUnique({
      where: { id },
    });

    if (!application) {
      throw new NotFoundException(`Application with ID ${id} not found`);
    }

    return this.prisma.application.update({
      where: { id },
      data: updateApplicationDto,
      include: {
        applicant: true,
        job: true,
      },
    });
  }

  async remove(id: string) {
    const application = await this.prisma.application.findUnique({
      where: { id },
    });

    if (!application) {
      throw new NotFoundException(`Application with ID ${id} not found`);
    }

    return this.prisma.application.delete({
      where: { id },
    });
  }

  async findByJob(jobId: string) {
    return this.prisma.application.findMany({
      where: { jobId },
      include: {
        applicant: true,
      },
      orderBy: {
        submittedAt: 'desc',
      },
    });
  }
}
