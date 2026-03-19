
"use client";
import api from "@/lib/api";

const mapApiStatus = (status: string) => {
  const map: Record<string, string> = {
    'SUBMITTED': 'Under Review',
    'UNDER_REVIEW': 'Under Review',
    'INTERVIEW_SCHEDULED': 'Interview Scheduled',
    'INTERVIEWED': 'Interview Scheduled',
    'ACCEPTED': 'Offer Extended',
    'REJECTED': 'Rejected',
    'ONBOARDING': 'Hired',
  };
  return map[status] || 'Under Review';
};

import { useState, useEffect } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { LogOut, Clock, CheckCircle, XCircle, AlertCircle, Download, Eye, Briefcase, MapPin, DollarSign, Trash2 } from "lucide-react";

const getStatusConfig = (status: string) => {
  switch (status) {
    case "Interview Scheduled":
      return {
        color: "bg-blue-100 text-blue-700",
        icon: <Clock className="h-4 w-4" />,
      };
    case "Under Review":
      return {
        color: "bg-yellow-100 text-yellow-700",
        icon: <AlertCircle className="h-4 w-4" />,
      };
    case "Rejected":
      return {
        color: "bg-red-100 text-red-700",
        icon: <XCircle className="h-4 w-4" />,
      };
    case "Application Submitted":
      return {
        color: "bg-green-100 text-green-700",
        icon: <CheckCircle className="h-4 w-4" />,
      };
    default:
      return {
        color: "bg-gray-100 text-gray-700",
        icon: <AlertCircle className="h-4 w-4" />,
      };
  }
};

export default function MyApplicationsPage() {
  const [applications, setApplications] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [isJobDialogOpen, setIsJobDialogOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState<any>(null);

  useEffect(() => {
  (async () => {
    try {
      const apiApps = await api.applications.getAll();
      const formatted = apiApps.map((app: any) => ({
        id: app.id,
        jobId: app.jobId,
        jobTitle: app.job?.title || '',
        department: app.job?.department || '',
        // location: app.job?.location || '',
        // location: app.job?.location || app.applicant?.resumeUrl || 'Remote',
        location: app.job?.location || 'Remote',
        jobType: app.job?.type || '',
        salary: app.job?.ctcRange || 'None',
        appliedDate: app.submittedAt,
        status: mapApiStatus(app.status),
        applicantName: app.applicant?.name || '',
        email: app.applicant?.email || '',
        phone: app.applicant?.phone || '',
        resume: app.applicant?.resumeUrl || '',
      }));
      setApplications(formatted);
    } catch (err) {
      console.error('Failed to load from API:', err);
      const savedApplications = localStorage.getItem("applications");
      if (savedApplications) setApplications(JSON.parse(savedApplications));
    }

    const savedJobs = localStorage.getItem("jobOpenings");
    if (savedJobs) setJobs(JSON.parse(savedJobs));
  })();
}, []);
  // useEffect(() => {
  //   const savedApplications = localStorage.getItem("applications");
  //   if (savedApplications) {
  //     setApplications(JSON.parse(savedApplications));
  //   }

  //   const savedJobs = localStorage.getItem("jobOpenings");
  //   if (savedJobs) {
  //     setJobs(JSON.parse(savedJobs));
  //   }
  // }, []);

  const handleLogout = () => {
    localStorage.removeItem("userType");
    window.location.href = "/login";
  };

  const handleViewJob = (application: any) => {
    // First try to match by job ID (most reliable)
    let job = jobs.find(j => j.id === application.jobId);
    
    // Fallback: try to match by title
    if (!job) {
      job = jobs.find(j => j.title === application.jobTitle || j.postingTitle === application.jobTitle);
    }
    
    if (job) {
      setSelectedJob(job);
      setIsJobDialogOpen(true);
    } else {
      alert("Job details not found. The job may have been deleted or modified.");
    }
  };
const handleDownloadApplication = (application: any) => {
    if (!application.resume) {
      alert("No resume attached to this application");
      return;
    }
    
    // If it's a full URL
    if (application.resume.startsWith('http')) {
      window.open(application.resume, '_blank');
      return;
    }
    
    // If it's just a filename, construct the backend URL
    const resumeUrl = `http://localhost:3001/uploads/resumes/${application.resume}`;
    window.open(resumeUrl, '_blank');
  };
  // const handleDownloadApplication = (application: any) => {
  //   if (application.resumeData && application.resumeData.data) {
  //     const link = document.createElement('a');
  //     link.href = application.resumeData.data;
  //     link.download = application.resumeData.name;
  //     document.body.appendChild(link);
  //     link.click();
  //     document.body.removeChild(link);
  //   } else if (application.resume) {
  //     alert("Resume file needs to be re-uploaded with the new system. Original filename: " + application.resume);
  //   } else {
  //     alert("No resume attached to this application");
  //   }
  // };

  const handleWithdrawApplication = (applicationId: number) => {
    if (confirm("Are you sure you want to withdraw this application? This action cannot be undone.")) {
      // Find the application to get job details
      const applicationToWithdraw = applications.find(app => app.id === applicationId);
      
      // Remove from applications list
      const updatedApplications = applications.filter(app => app.id !== applicationId);
      setApplications(updatedApplications);
      
      // Update localStorage (this affects both applicant and admin views)
      localStorage.setItem("applications", JSON.stringify(updatedApplications));
      
      // Decrement job applicant count
      if (applicationToWithdraw && applicationToWithdraw.jobId) {
        const savedJobs = localStorage.getItem("jobOpenings");
        if (savedJobs) {
          const jobsList = JSON.parse(savedJobs);
          const updatedJobs = jobsList.map((job: any) => {
            if (job.id === applicationToWithdraw.jobId) {
              return { ...job, applicants: Math.max((job.applicants || 1) - 1, 0) };
            }
            return job;
          });
          localStorage.setItem("jobOpenings", JSON.stringify(updatedJobs));
        }
      }
      
      alert("Application withdrawn successfully");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar */}
      <nav className="bg-white border-b shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <img src="/pristine-forests.jpg" alt="Pristine Forests" className="h-8 w-8 rounded object-cover" />
            <span className="font-bold text-xl text-gray-900">Pristine Forests Recruit</span>
          </div>
          
          <div className="flex items-center space-x-6">
            <Link href="/applicant" className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">
              Browse Jobs
            </Link>
            <Link href="/applicant/applications" className="text-sm font-medium text-gray-900 transition-colors">
              My Applications
            </Link>
            <Link href="/applicant/profile" className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">
              Profile
            </Link>
            <div className="relative group">
              <button 
                onClick={handleLogout}
                className="p-2 hover:bg-gray-100 rounded-full transition-all duration-200"
              >
                <LogOut className="h-5 w-5 text-gray-700" />
              </button>
              <div className="absolute right-0 top-full mt-1 bg-gray-900 text-white text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap">
                Logout
              </div>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8 animate-fade-in">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">My Applications</h1>
          <p className="text-gray-600">Track the status of your job applications</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          <Card className="animate-scale-in">
            <CardContent className="p-6">
              <div className="text-sm text-gray-600 mb-1">Total Applied</div>
              <div className="text-3xl font-bold">{applications.length}</div>
            </CardContent>
          </Card>
          <Card className="animate-scale-in animate-delay-100">
            <CardContent className="p-6">
              <div className="text-sm text-gray-600 mb-1">Under Review</div>
              <div className="text-3xl font-bold text-yellow-600">
                {applications.filter((app: any) => app.status === "Under Review").length}
              </div>
            </CardContent>
          </Card>
          <Card className="animate-scale-in animate-delay-200">
            <CardContent className="p-6">
              <div className="text-sm text-gray-600 mb-1">Interviews</div>
              <div className="text-3xl font-bold text-blue-600">
                {applications.filter((app: any) => app.status === "Interview Scheduled").length}
              </div>
            </CardContent>
          </Card>
          <Card className="animate-scale-in animate-delay-300">
            <CardContent className="p-6">
              <div className="text-sm text-gray-600 mb-1">Response Rate</div>
              <div className="text-3xl font-bold text-green-600">75%</div>
            </CardContent>
          </Card>
        </div>

        {/* Applications List */}
        <div className="space-y-4">
          {applications.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <Briefcase className="h-16 w-16 mx-auto text-gray-300 mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">No Applications Yet</h3>
                <p className="text-gray-600 mb-4">Start browsing jobs and apply to opportunities that match your skills!</p>
                <Link href="/applicant">
                  <Button className="bg-teal-600 hover:bg-teal-700">Browse Jobs</Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            applications.map((application: any, index: number) => {
              const statusConfig = getStatusConfig(application.status);
              return (
                <Card key={application.id} className="hover:shadow-md transition-all duration-300 animate-fade-in-up" style={{animationDelay: `${index * 0.1}s`}}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="text-xl font-semibold text-gray-900 mb-1">
                            {application.jobTitle}
                          </h3>
                          <p className="text-gray-600 font-medium">{application.department || 'Pristine Forests'}</p>
                        </div>
                        <Badge className={statusConfig.color}>
                          <span className="flex items-center gap-1">
                            {statusConfig.icon}
                            {application.status}
                          </span>
                        </Badge>
                      </div>

                      <div className="grid grid-cols-3 gap-4 mb-4">
                        <div>
                          <div className="text-xs text-gray-600">Location</div>
                          {/* <div className="text-sm font-medium">{application.location}</div> */}
                          <div className="text-sm font-medium">{application.location || 'Remote'}</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-600">Salary Range</div>
                          <div className="text-sm font-medium">{application.salary}</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-600">Applied Date</div>
                          <div className="text-sm font-medium">
                            {new Date(application.appliedDate).toLocaleDateString()}
                          </div>
                        </div>
                      </div>

                      {application.interviewDate && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                          <div className="flex items-center text-blue-700">
                            <Clock className="h-4 w-4 mr-2" />
                            <span className="text-sm font-medium">
                              Interview scheduled for {new Date(application.interviewDate).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      )}

                      {application.rejectionReason && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
                          <div className="text-red-700 text-sm">
                            <span className="font-medium">Reason: </span>
                            {application.rejectionReason}
                          </div>
                        </div>
                      )}

                      <div className="flex gap-3">
                        <Button variant="outline" size="sm" onClick={() => handleViewJob(application)}>
                          <Eye className="h-4 w-4 mr-2" />
                          View Job
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => handleDownloadApplication(application)}>
                          <Download className="h-4 w-4 mr-2" />
                          Download Resume
                        </Button>
                        {application.status === "Interview Scheduled" && (
                          <Button size="sm">View Interview Details</Button>
                        )}
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => handleWithdrawApplication(application.id)}
                          className="text-red-600 border-red-300 hover:bg-red-50 hover:text-red-700 hover:border-red-400"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Withdraw
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
          )}
        </div>
      </main>

      {/* Job Details Dialog */}
      <Dialog open={isJobDialogOpen} onOpenChange={setIsJobDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto bg-white text-gray-900">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-gray-900">{selectedJob?.title}</DialogTitle>
          </DialogHeader>
          {selectedJob && (
            <div className="space-y-6 py-4">
              <div className="flex flex-wrap gap-4">
                <div className="flex items-center text-gray-700">
                  <Briefcase className="h-4 w-4 mr-2" />
                  <span className="text-sm">{selectedJob.department}</span>
                </div>
                <div className="flex items-center text-gray-700">
                  <MapPin className="h-4 w-4 mr-2" />
                  <span className="text-sm">{selectedJob.location}</span>
                </div>
                <div className="flex items-center text-gray-700">
                  <DollarSign className="h-4 w-4 mr-2" />
                  <span className="text-sm">{selectedJob.salary}</span>
                </div>
                <div className="flex items-center text-gray-700">
                  <Clock className="h-4 w-4 mr-2" />
                  <span className="text-sm">{selectedJob.employmentType}</span>
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-lg text-gray-900 mb-2">Job Description</h3>
                <p className="text-gray-700 whitespace-pre-wrap">{selectedJob.description}</p>
              </div>

              <div>
                <h3 className="font-semibold text-lg text-gray-900 mb-2">Requirements</h3>
                <p className="text-gray-700 whitespace-pre-wrap">{selectedJob.requirements}</p>
              </div>

              {selectedJob.benefits && (
                <div>
                  <h3 className="font-semibold text-lg text-gray-900 mb-2">Benefits</h3>
                  <p className="text-gray-700 whitespace-pre-wrap">{selectedJob.benefits}</p>
                </div>
              )}

              <div className="flex gap-3 pt-4 border-t">
                <Button variant="outline" className="flex-1" onClick={() => setIsJobDialogOpen(false)}>
                  Close
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
