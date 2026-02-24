// Shared types across frontend and backend

export enum UserRole {
  ADMIN = 'ADMIN',
  HR = 'HR',
  RECRUITER = 'RECRUITER',
}

export enum JobType {
  FULL_TIME = 'FULL_TIME',
  PART_TIME = 'PART_TIME',
  CONTRACT = 'CONTRACT',
  INTERNSHIP = 'INTERNSHIP',
}

export enum ApplicationStatus {
  SUBMITTED = 'SUBMITTED',
  UNDER_REVIEW = 'UNDER_REVIEW',
  INTERVIEW_SCHEDULED = 'INTERVIEW_SCHEDULED',
  INTERVIEWED = 'INTERVIEWED',
  ACCEPTED = 'ACCEPTED',
  REJECTED = 'REJECTED',
  ONBOARDING = 'ONBOARDING',
}

export enum ApplicationFlag {
  PENDING = 'PENDING',
  GREEN = 'GREEN',
  YELLOW = 'YELLOW',
  RED = 'RED',
}

export interface LLMAnalysisResult {
  skillsMatchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  projectQuality: number;
  originalityScore: number;
  redFlags: string[];
  recommendation: 'STRONG_FIT' | 'GOOD_FIT' | 'MAYBE' | 'REJECT';
  aiGeneratedContent: boolean;
  genericProjects: string[];
  collegeBonus: number;
  finalScore: number;
}

export interface JobRequirements {
  skills: string[];
  experience: string;
  education: string;
  preferredQualifications?: string[];
}

export interface ScoringCriteria {
  skillsMatchWeight: number; // 0-100
  projectQualityWeight: number;
  originalityWeight: number;
  collegeWeight: number;
  achievementsWeight: number;
}
