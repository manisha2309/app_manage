/**
 * Storage Service - Hybrid localStorage + PostgreSQL
 * Saves to both places for backwards compatibility while migrating to PostgreSQL
 */

import api, { type Application, type Job, type Interview } from './api';

// Transform localStorage format to API format
function transformToApiFormat(localStorageApp: any): any {
  return {
    // jobId: localStorageApp.jobId || 'default-job-id', // Default job for imports
    jobId: localStorageApp.jobId || localStorageApp.id || 'default-job-id',
    applicantName: localStorageApp.applicantName,
    applicantEmail: localStorageApp.email,
    phone: localStorageApp.phone || 'N/A',
    resumeUrl: localStorageApp.resume || localStorageApp.resumeUrl || '',
    linkedinUrl: localStorageApp.linkedin || null,
    llmAnalysis: {
      analysis: localStorageApp.aiAnalysis || null,
      ragDetections: localStorageApp.ragDetections || null,
      githubVerification: localStorageApp.githubVerification || null,
      resumeData: localStorageApp.resumeData || null, // Preserve for frontend
    },
    score: localStorageApp.aiScore || null,
    status: mapStatus(localStorageApp.status),
    flag: mapFlag(localStorageApp),
    warningMessage: localStorageApp.warningMessage || null,
  };
}

// Transform API format to localStorage format
function transformToLocalFormat(apiApp: Application): any {
  const llmAnalysis = apiApp.llmAnalysis as any;
  return {
    id: apiApp.id,
    applicantName: apiApp.applicant?.name || '',
    email: apiApp.applicant?.email || '',
    phone: apiApp.applicant?.phone || '',
    jobTitle: apiApp.job?.title || '',
    jobId: apiApp.jobId,
    resume: apiApp.applicant?.resumeUrl || '',
    resumeUrl: apiApp.applicant?.resumeUrl || '',
    linkedin: apiApp.applicant?.linkedinUrl || null,
    skills: '', // Extract from llmAnalysis if needed
    experience: '', // Extract from llmanalysis if needed
    education: '', // Extract from llmAnalysis if needed
    aiAnalysis: llmAnalysis?.analysis || null,
    aiScore: apiApp.score || null,
    status: mapStatusToLocal(apiApp.status),
    // submittedDate: apiApp.submittedAt,
    appliedDate: apiApp.submittedAt,
    aiAnalyzedDate: apiApp.updatedAt,
    resumeData: llmAnalysis?.resumeData || null, // Preserve for frontend
    ragDetections: llmAnalysis?.ragDetections || null,
    githubVerification: llmAnalysis?.githubVerification || null,
    warningMessage: apiApp.warningMessage || null,
  };
}

function mapStatus(localStatus: string): Application['status'] {
  const statusMap: Record<string, Application['status']> = {
    'New Application': 'SUBMITTED',
    'Under Review': 'UNDER_REVIEW',
    'Interview Scheduled': 'INTERVIEW_SCHEDULED',
    'Interviewed': 'INTERVIEWED',
    'Shortlisted': 'UNDER_REVIEW',
    'Offer Extended': 'ACCEPTED',
    'Hired': 'ONBOARDING',
    'Rejected': 'REJECTED',
  };
  return statusMap[localStatus] || 'SUBMITTED';
}

function mapStatusToLocal(apiStatus: Application['status']): string {
  const statusMap: Record<Application['status'], string> = {
    'SUBMITTED': 'New Application',
    'UNDER_REVIEW': 'Under Review',
    'INTERVIEW_SCHEDULED': 'Interview Scheduled',
    'INTERVIEWED': 'Interviewed',
    'ACCEPTED': 'Offer Extended',
    'REJECTED': 'Rejected',
    'ONBOARDING': 'Hired',
  };
  return statusMap[apiStatus] || 'Under Review';
}

function mapFlag(localApp: any): Application['flag'] {
  if (localApp.aiScore >= 8) return 'GREEN';
  if (localApp.aiScore >= 6) return 'YELLOW';
  if (localApp.aiScore < 6) return 'RED';
  return 'PENDING';
}

export const storageService = {
  /**
   * Load applications - Try API first, fallback to localStorage
   */
  async loadApplications(): Promise<any[]> {
    try {
      console.log('📡 Loading applications from PostgreSQL API...');
      const apiApps = await api.applications.getAll();
      
      const localApps = apiApps.map(transformToLocalFormat);
      
      // Cache in localStorage for instant next load
      localStorage.setItem('applications', JSON.stringify(localApps));
      
      console.log(`✅ Loaded ${apiApps.length} applications from PostgreSQL`);
      return localApps;
    } catch (error) {
      console.warn('⚠️ API loading failed, falling back to localStorage:', error);
      const saved = localStorage.getItem('applications');
      return saved ? JSON.parse(saved) : [];
    }
  },

  /**
   * Save applications - Save to BOTH API and localStorage
   */
  // async saveApplications(applications: any[]): Promise<void> {
  //   // Always save to localStorage immediately (fast)
  //   localStorage.setItem('applications', JSON.stringify(applications));
    
  //   // Then sync to API in background (slower but permanent)
  //   try {
  //     console.log(`💾 Syncing ${applications.length} applications to PostgreSQL...`);
      
  //     // For each application, upsert to API
  //     for (const app of applications) {
  //       try {
  //         if (!app.id || String(app.id).startsWith('temp-')) {
  //           // New application - create
  //           const apiData = transformToApiFormat(app);
  //           await api.applications.create(apiData);
  //         } else {
  //           // Existing application - update
  //           await api.applications.update(String(app.id), {
  //             status: mapStatus(app.status),
  //             llmAnalysis: {
  //               analysis: app.aiAnalysis,
  //               ragDetections: app.ragDetections,
  //               githubVerification: app.githubVerification,
  //             },
  //             score: app.aiScore,
  //             warningMessage: app.warningMessage,
  //           });
  //         }
  //       } catch (err) {
  //         console.error(`Failed to sync application ${app.id}:`, err);
  //         // Continue with other applications
  //       }
  //     }
      
  //     console.log('✅ Successfully synced to PostgreSQL');
  //   } catch (error) {
  //     console.error('❌ Failed to sync to API:', error);
  //     // Data is still in localStorage, so not critical
  //   }
  // },
  async saveApplications(applications: any[]): Promise<void> {
  localStorage.setItem('applications', JSON.stringify(applications));

  try {
    for (const app of applications) {
      try {
        const apiData = transformToApiFormat(app);
        
        // Only create if jobId is valid
        if (!apiData.jobId || apiData.jobId === 'default-job-id') {
          console.warn('Skipping app with invalid jobId:', app.id);
          continue;
        }

        // Always try to create — let the backend handle duplicates
        await api.applications.create(apiData);
        console.log('✅ Application saved to database');
      } catch (err: any) {
        // If already exists (409) that's fine, skip it
        if (err.message && err.message.includes('Already applied')) {
          console.log('ℹ️ Application already exists in database');
        } else {
          console.error('Failed to sync application:', err.message);
        }
      }
    }
  } catch (error) {
    console.error('Failed to sync to API:', error);
  }
},

  /**
   * Load jobs
   */
  async loadJobs(): Promise<any[]> {
    try {
      const apiJobs = await api.jobs.getAll();
      const localJobs = apiJobs.map(job => ({
        id: job.id,
        jobTitle: job.title,
        department: job.department,
        location: job.location,
        type: job.type,
        description: job.fullDescription,
        jobDescription: job.fullDescription,
        shortDescription: job.shortDescription,
        requiredSkills: job.requirements.skills?.join(', ') || '',
        requirements: job.requirements,
        ctc: job.ctcRange || '',
        postedDate: job.createdAt,
        isActive: job.isActive,
      }));
      
      localStorage.setItem('jobOpenings', JSON.stringify(localJobs));
      return localJobs;
    } catch (error) {
      console.warn('Failed to load jobs from API, using localStorage:', error);
      const saved = localStorage.getItem('jobOpenings');
      return saved ? JSON.parse(saved) : [];
    }
  },

  /**
   * Load interviews
   */
  async loadInterviews(): Promise<any[]> {
    try {
      const apiInterviews = await api.interviews.getAll();
      const localInterviews = apiInterviews.map(interview => ({
        id: interview.id,
        candidateName: interview.application?.applicant?.name || '',
        candidateEmail: interview.application?.applicant?.email || '',
        jobTitle: interview.application?.job?.title || '',
        date: interview.scheduledAt || '',
        time: interview.scheduledAt ? new Date(interview.scheduledAt).toLocaleTimeString() : '',
        interviewer: interview.interviewer?.name || '',
        location: interview.meetingLink || 'TBD',
        status: interview.status,
        applicationId: interview.applicationId,
      }));
      
      localStorage.setItem('interviews', JSON.stringify(localInterviews));
      return localInterviews;
    } catch (error) {
      console.warn('Failed to load interviews from API, using localStorage:', error);
      const saved = localStorage.getItem('interviews');
      return saved ? JSON.parse(saved) : [];
    }
  },

  /**
   * Save interview
   */
  async saveInterview(interview: any): Promise<void> {
    // Save to localStorage
    const saved = localStorage.getItem('interviews');
    const interviews = saved ? JSON.parse(saved) : [];
    interviews.push(interview);
    localStorage.setItem('interviews', JSON.stringify(interviews));
    
    // Sync to API
    try {
      await api.interviews.create({
        applicationId: interview.applicationId,
        scheduledAt: interview.date ? new Date(interview.date).toISOString() : undefined,
        meetingLink: interview.location,
        interviewerId: 'default-interviewer-id', // Default interviewer
        status: 'SCHEDULED',
      });
    } catch (error) {
      console.error('Failed to sync interview to API:', error);
    }
  },
};

export default storageService;
