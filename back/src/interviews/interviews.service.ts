import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateInterviewDto, UpdateInterviewDto } from './dto/interview.dto';

@Injectable()
export class InterviewsService {
  constructor(private prisma: PrismaService) {}

  async create(createInterviewDto: CreateInterviewDto) {
    return this.prisma.interview.create({
      data: {
        applicationId: createInterviewDto.applicationId,
        scheduledAt: createInterviewDto.scheduledAt ? new Date(createInterviewDto.scheduledAt) : null,
        meetingLink: createInterviewDto.meetingLink,
        interviewerId: createInterviewDto.interviewerId,
        status: createInterviewDto.status || 'SCHEDULED',
        suggestedQuestions: createInterviewDto.suggestedQuestions || null,
        transcriptUrl: createInterviewDto.transcriptUrl,
      },
      include: {
        application: {
          include: {
            applicant: true,
            job: true,
          },
        },
        interviewer: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  async findAll() {
    return this.prisma.interview.findMany({
      include: {
        application: {
          include: {
            applicant: true,
            job: {
              select: {
                id: true,
                title: true,
                department: true,
              },
            },
          },
        },
        interviewer: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        scheduledAt: 'asc',
      },
    });
  }

  async findOne(id: string) {
    const interview = await this.prisma.interview.findUnique({
      where: { id },
      include: {
        application: {
          include: {
            applicant: true,
            job: true,
          },
        },
        interviewer: true,
      },
    });

    if (!interview) {
      throw new NotFoundException(`Interview with ID ${id} not found`);
    }

    return interview;
  }

  async update(id: string, updateInterviewDto: UpdateInterviewDto) {
    const interview = await this.prisma.interview.findUnique({
      where: { id },
    });

    if (!interview) {
      throw new NotFoundException(`Interview with ID ${id} not found`);
    }

    return this.prisma.interview.update({
      where: { id },
      data: {
        scheduledAt: updateInterviewDto.scheduledAt ? new Date(updateInterviewDto.scheduledAt) : undefined,
        meetingLink: updateInterviewDto.meetingLink,
        status: updateInterviewDto.status,
        suggestedQuestions: updateInterviewDto.suggestedQuestions,
        transcriptUrl: updateInterviewDto.transcriptUrl,
      },
      include: {
        application: {
          include: {
            applicant: true,
            job: true,
          },
        },
        interviewer: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  async remove(id: string) {
    const interview = await this.prisma.interview.findUnique({
      where: { id },
    });

    if (!interview) {
      throw new NotFoundException(`Interview with ID ${id} not found`);
    }

    return this.prisma.interview.delete({
      where: { id },
    });
  }
}
