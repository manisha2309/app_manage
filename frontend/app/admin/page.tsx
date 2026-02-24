"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Maximize2, Clock, User, ChevronDown } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";

interface Application {
  id: string;
  jobId: string;
  jobTitle: string;
  name: string;
  email: string;
  phone: string;
  resume: string;
  coverLetter?: string;
  status: string;
  appliedDate: string;
}

interface JobPipeline {
  jobId: string;
  jobTitle: string;
  stages: {
    underReview: number;
    reviewCompleted: number;
    interviewScheduled: number;
    offerExtended: number;
    hired: number;
    rejected: number;
  };
  totalCandidates: number;
}

export default function AdminPage() {
  const router = useRouter();
  const [pipelineData, setPipelineData] = useState<JobPipeline[]>([]);

  useEffect(() => {
    const userType = localStorage.getItem("userType");
    if (userType !== "admin") {
      router.push("/login");
    }
  }, [router]);

  const loadPipelineData = () => {
    const applicationsData = localStorage.getItem("applications");
    const interviewsData = localStorage.getItem("interviews");
    
    if (applicationsData) {
      let applications: any[] = JSON.parse(applicationsData);
      
      // Clean up: Sync interview status with actual interviews
      if (interviewsData) {
        const interviews = JSON.parse(interviewsData);
        const candidatesWithInterviews = new Set(interviews.map((i: any) => i.candidateName));
        
        let needsUpdate = false;
        applications = applications.map((app) => {
          // If status is "Interview Scheduled" but no interview exists, reset to "Under Review"
          const candidateName = app.applicantName || app.name;
          if (app.status === "Interview Scheduled" && !candidatesWithInterviews.has(candidateName)) {
            needsUpdate = true;
            return { ...app, status: "Under Review" };
          }
          return app;
        });
        
        if (needsUpdate) {
          localStorage.setItem("applications", JSON.stringify(applications));
        }
      }
      
      // Group applications by job
      const jobMap = new Map<string, JobPipeline>();
      
      applications.forEach((app) => {
        if (!jobMap.has(app.jobId)) {
          jobMap.set(app.jobId, {
            jobId: app.jobId,
            jobTitle: app.jobTitle,
            stages: {
              underReview: 0,
              reviewCompleted: 0,
              interviewScheduled: 0,
              offerExtended: 0,
              hired: 0,
              rejected: 0,
            },
            totalCandidates: 0,
          });
        }
        
        const pipeline = jobMap.get(app.jobId)!;
        pipeline.totalCandidates++;
        
        // Count by status
        switch (app.status) {
          case "Under Review":
            pipeline.stages.underReview++;
            break;
          case "Review Completed":
            pipeline.stages.reviewCompleted++;
            break;
          case "Interview Scheduled":
            pipeline.stages.interviewScheduled++;
            break;
          case "Offer Extended":
            pipeline.stages.offerExtended++;
            break;
          case "Hired":
            pipeline.stages.hired++;
            break;
          case "Rejected":
            pipeline.stages.rejected++;
            break;
        }
      });
      
      setPipelineData(Array.from(jobMap.values()));
    } else {
      setPipelineData([]);
    }
  };

  useEffect(() => {
    // Initial load after a tick
    requestAnimationFrame(() => loadPipelineData());

    // Refresh every 3 seconds to catch updates
    const interval = setInterval(loadPipelineData, 3000);

    // Also listen for storage events (for cross-tab updates)
    window.addEventListener('storage', loadPipelineData);

    return () => {
      clearInterval(interval);
      window.removeEventListener('storage', loadPipelineData);
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("userType");
    router.push("/login");
  };

  return (
    <>
      <Navbar />
      <main className="bg-gray-50 min-h-screen p-6">
        <div className="max-w-7xl mx-auto">
          {/* Welcome Header */}
          <div className="mb-8 flex items-center justify-between">
            <h1 className="text-2xl font-semibold text-gray-900">Welcome Aditya Raj</h1>
            <Button variant="outline" onClick={handleLogout}>
              Logout
            </Button>
          </div>

          {/* Hiring Pipeline */}
          <Card className="mb-6 shadow-sm">
            <CardHeader className="border-b bg-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <CardTitle className="text-lg font-semibold">Hiring Pipeline</CardTitle>
                  <button className="p-1 hover:bg-gray-100 rounded">
                    <Maximize2 className="h-4 w-4 text-gray-500" />
                  </button>
                </div>
                <div className="flex items-center space-x-2">
                  <Button variant="ghost" size="sm" className="text-sm">
                    All Users <ChevronDown className="h-4 w-4 ml-1" />
                  </Button>
                  <Button variant="ghost" size="sm" className="text-sm">
                    All Departments <ChevronDown className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              {/* Pipeline Header */}
              <div className="grid grid-cols-7 gap-2 mb-4 text-sm font-medium text-gray-600">
                <div className="col-span-1">Job Position</div>
                <div className="col-span-1 text-center">Under Review</div>
                <div className="col-span-1 text-center">Review Done</div>
                <div className="col-span-1 text-center">Interview</div>
                <div className="col-span-1 text-center">Offer</div>
                <div className="col-span-1 text-center">Hired</div>
                <div className="col-span-1 text-center">Rejected</div>
              </div>

              {/* Pipeline Items */}
              <div className="space-y-3">
                {pipelineData.length === 0 ? (
                  <div className="text-center text-gray-500 py-8">
                    No applications yet. Candidates will appear here as they apply.
                  </div>
                ) : (
                  pipelineData.map((job) => (
                    <div key={job.jobId} className="grid grid-cols-7 gap-2 items-center">
                      <div className="col-span-1">
                        <div className="flex items-center space-x-2">
                          <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
                            <User className="h-4 w-4 text-blue-600" />
                          </div>
                          <div>
                            <div className="text-sm font-medium text-blue-600 hover:underline cursor-pointer">
                              {job.jobTitle}
                            </div>
                            <div className="text-xs text-gray-500">{job.totalCandidates} candidates</div>
                          </div>
                        </div>
                      </div>
                      
                      {/* Under Review */}
                      <div className="col-span-1 flex justify-center">
                        {job.stages.underReview > 0 && (
                          <div className="bg-yellow-100 border-2 border-yellow-300 rounded-lg px-3 py-2 text-center min-w-[60px]">
                            <div className="text-base font-semibold text-yellow-700">{job.stages.underReview}</div>
                          </div>
                        )}
                      </div>
                      
                      {/* Review Completed */}
                      <div className="col-span-1 flex justify-center">
                        {job.stages.reviewCompleted > 0 && (
                          <div className="bg-blue-100 border-2 border-blue-300 rounded-lg px-3 py-2 text-center min-w-[60px]">
                            <div className="text-base font-semibold text-blue-700">{job.stages.reviewCompleted}</div>
                          </div>
                        )}
                      </div>
                      
                      {/* Interview Scheduled */}
                      <div className="col-span-1 flex justify-center">
                        {job.stages.interviewScheduled > 0 && (
                          <div className="bg-blue-100 border-2 border-blue-300 rounded-lg px-3 py-2 text-center min-w-[60px]">
                            <div className="text-base font-semibold text-blue-700">{job.stages.interviewScheduled}</div>
                          </div>
                        )}
                      </div>
                      
                      {/* Offer Extended */}
                      <div className="col-span-1 flex justify-center">
                        {job.stages.offerExtended > 0 && (
                          <div className="bg-green-100 border-2 border-green-300 rounded-lg px-3 py-2 text-center min-w-[60px]">
                            <div className="text-base font-semibold text-green-700">{job.stages.offerExtended}</div>
                          </div>
                        )}
                      </div>
                      
                      {/* Hired */}
                      <div className="col-span-1 flex justify-center">
                        {job.stages.hired > 0 && (
                          <div className="bg-emerald-100 border-2 border-emerald-300 rounded-lg px-3 py-2 text-center min-w-[60px]">
                            <div className="text-base font-semibold text-emerald-700">{job.stages.hired}</div>
                          </div>
                        )}
                      </div>
                      
                      {/* Rejected */}
                      <div className="col-span-1 flex justify-center">
                        {job.stages.rejected > 0 && (
                          <div className="bg-red-100 border-2 border-red-300 rounded-lg px-3 py-2 text-center min-w-[60px]">
                            <div className="text-base font-semibold text-red-700">{job.stages.rejected}</div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* Analytics Section */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Time-to-fill */}
            <Card className="shadow-sm">
              <CardHeader className="border-b bg-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <CardTitle className="text-lg font-semibold">Time-to-fill</CardTitle>
                    <Clock className="h-4 w-4 text-gray-400" />
                    <button className="p-1 hover:bg-gray-100 rounded">
                      <Maximize2 className="h-4 w-4 text-gray-500" />
                    </button>
                  </div>
                  <Button variant="ghost" size="sm" className="text-sm">
                    All Users <ChevronDown className="h-4 w-4 ml-1" />
                  </Button>
                </div>
                <div className="flex space-x-4 mt-3">
                  <Badge variant="outline" className="rounded-full">
                    Job Opening
                  </Badge>
                  <Badge variant="outline" className="text-gray-500 rounded-full">
                    Department
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                <div className="h-48 flex items-center justify-center text-gray-400">
                  <div className="text-center">
                    <div className="text-sm">No data available</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Time-to-hire */}
            <Card className="shadow-sm">
              <CardHeader className="border-b bg-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <CardTitle className="text-lg font-semibold">Time-to-hire</CardTitle>
                    <Clock className="h-4 w-4 text-gray-400" />
                    <button className="p-1 hover:bg-gray-100 rounded">
                      <Maximize2 className="h-4 w-4 text-gray-500" />
                    </button>
                  </div>
                  <Button variant="ghost" size="sm" className="text-sm">
                    All Users <ChevronDown className="h-4 w-4 ml-1" />
                  </Button>
                </div>
                <div className="flex space-x-4 mt-3">
                  <Badge variant="outline" className="rounded-full">
                    Candidate
                  </Badge>
                  <Badge variant="outline" className="text-gray-500 rounded-full">
                    Department
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                <div className="h-48 flex items-center justify-center text-gray-400">
                  <div className="text-center">
                    <div className="text-sm">No data available</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </>
  );
}
