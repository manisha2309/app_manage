// API Client for backend communication
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

interface ApiError {
  message: string;
  statusCode: number;
}

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    
 const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const config: RequestInit = {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        const error: ApiError = await response.json().catch(() => ({
          message: 'An error occurred',
          statusCode: response.status,
        }));
        throw new Error (error.message || `HTTP ${response.status}`);
      }

      // Handle 204 No Content
      if (response.status === 204) {
        return null as T;
      }

      return await response.json();
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  // GET request
  async get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  // POST request
  async post<T>(endpoint: string, data: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // PATCH request
  async patch<T>(endpoint: string, data: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  // DELETE request
  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }
}

export const apiClient = new ApiClient(API_BASE_URL);

// Application Types
export interface Applicant {
  id: string;
  name: string;
  email: string;
  phone: string;
  linkedinUrl?: string;
  photoUrl?: string;
  resumeUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface Application {
  id: string;
  jobId: string;
  applicantId: string;
  status: 'SUBMITTED' | 'UNDER_REVIEW' | 'INTERVIEW_SCHEDULED' | 'INTERVIEWED' | 'ACCEPTED' | 'REJECTED' | 'ONBOARDING';
  llmAnalysis?: any;
  score?: number;
  flag: 'PENDING' | 'GREEN' | 'YELLOW' | 'RED';
  warningMessage?: string;
  submittedAt: string;
  updatedAt: string;
  applicant?: Applicant;
  job?: Job;
  interviews?: Interview[];
  answers?: any[];
answerScore?: number | null;
answerSummary?: string | null;
answerScores?: any[] | null;
}

export interface Job {
  id: string;
  title: string;
  department: string;
  location: string;
  type: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP';
  shortDescription: string;
  fullDescription: string;
  requirements: {
    skills: string[];
    experience: string;
    education: string;
  };
  ctcRange?: string;
  isActive: boolean;
  llmPrompt?: string;
  scoringCriteria?: any;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  _count?: {
    applications: number;
  };
}

export interface Interview {
  id: string;
  applicationId: string;
  scheduledAt?: string;
  meetingLink?: string;
  interviewerId: string;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
  suggestedQuestions?: any;
  transcriptUrl?: string;
  createdAt: string;
  updatedAt: string;
  application?: Application;
  interviewer?: {
    id: string;
    name: string;
    email: string;
  };
}

// API Service
export const api = {
  // Applications
  applications: {
    getAll: () => apiClient.get<Application[]>('/applications'),
    getOne: (id: string) => apiClient.get<Application>(`/applications/${id}`),
    create: (data: {
      jobId: string;
      applicantName: string;
      applicantEmail: string;
      phone: string;
      resumeUrl: string;
      linkedinUrl?: string;
      llmAnalysis?: any;
      score?: number;
      status?: Application['status'];
      flag?: Application['flag'];
      warningMessage?: string;
    }) => apiClient.post<Application>('/applications', data),
    update: (id: string, data: Partial<Application>) => 
      apiClient.patch<Application>(`/applications/${id}`, data),
    delete: (id: string) => apiClient.delete<void>(`/applications/${id}`),
    getByJob: (jobId: string) => apiClient.get<Application[]>(`/applications/job/${jobId}`),
  },

  // Jobs
  jobs: {
    getAll: (includeInactive = false) => 
      apiClient.get<Job[]>(`/jobs?includeInactive=${includeInactive}`),
    getOne: (id: string) => apiClient.get<Job>(`/jobs/${id}`),
    create: (data: Omit<Job, 'id' | 'createdAt' | 'updatedAt'>) => 
      apiClient.post<Job>('/jobs', data),
    update: (id: string, data: Partial<Job>) => 
      apiClient.patch<Job>(`/jobs/${id}`, data),
    delete: (id: string) => apiClient.delete<void>(`/jobs/${id}`),
  },

  // Interviews
  interviews: {
    getAll: () => apiClient.get<Interview[]>('/interviews'),
    getOne: (id: string) => apiClient.get<Interview>(`/interviews/${id}`),
    create: (data: {
      applicationId: string;
      scheduledAt?: string;
      meetingLink?: string;
      interviewerId: string;
      status?: Interview['status'];
      suggestedQuestions?: any;
    }) => apiClient.post<Interview>('/interviews', data),
    update: (id: string, data: Partial<Interview>) => 
      apiClient.patch<Interview>(`/interviews/${id}`, data),
    delete: (id: string) => apiClient.delete<void>(`/interviews/${id}`),
  },

  // Health check
  health: () => apiClient.get<{ status: string; timestamp: string }>('/health'),
};

export default api;
