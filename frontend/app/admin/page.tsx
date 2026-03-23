// "use client";

// import { useEffect, useState } from "react";
// import { useRouter } from "next/navigation";
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
// import { Badge } from "@/components/ui/badge";
// import { Button } from "@/components/ui/button";
// import { Maximize2, Clock, User, ChevronDown } from "lucide-react";
// import { Navbar } from "@/components/layout/Navbar";

// interface Application {
//   id: string;
//   jobId: string;
//   jobTitle: string;
//   name: string;
//   email: string;
//   phone: string;
//   resume: string;
//   coverLetter?: string;
//   status: string;
//   appliedDate: string;
// }

// interface JobPipeline {
//   jobId: string;
//   jobTitle: string;
//   stages: {
//     underReview: number;
//     reviewCompleted: number;
//     interviewScheduled: number;
//     offerExtended: number;
//     hired: number;
//     rejected: number;
//   };
//   totalCandidates: number;
// }

// export default function AdminPage() {
//   const router = useRouter();
//   const [pipelineData, setPipelineData] = useState<JobPipeline[]>([]);

//   useEffect(() => {
//     const userType = localStorage.getItem("userType");
//     if (userType !== "admin") {
//       router.push("/login");
//     }
//   }, [router]);

//   const loadPipelineData = () => {
//     const applicationsData = localStorage.getItem("applications");
//     const interviewsData = localStorage.getItem("interviews");
    
//     if (applicationsData) {
//       let applications: any[] = JSON.parse(applicationsData);
      
//       // Clean up: Sync interview status with actual interviews
//       if (interviewsData) {
//         const interviews = JSON.parse(interviewsData);
//         const candidatesWithInterviews = new Set(interviews.map((i: any) => i.candidateName));
        
//         let needsUpdate = false;
//         applications = applications.map((app) => {
//           // If status is "Interview Scheduled" but no interview exists, reset to "Under Review"
//           const candidateName = app.applicantName || app.name;
//           if (app.status === "Interview Scheduled" && !candidatesWithInterviews.has(candidateName)) {
//             needsUpdate = true;
//             return { ...app, status: "Under Review" };
//           }
//           return app;
//         });
        
//         if (needsUpdate) {
//           localStorage.setItem("applications", JSON.stringify(applications));
//         }
//       }
      
//       // Group applications by job
//       const jobMap = new Map<string, JobPipeline>();
      
//       applications.forEach((app) => {
//         if (!jobMap.has(app.jobId)) {
//           jobMap.set(app.jobId, {
//             jobId: app.jobId,
//             jobTitle: app.jobTitle,
//             stages: {
//               underReview: 0,
//               reviewCompleted: 0,
//               interviewScheduled: 0,
//               offerExtended: 0,
//               hired: 0,
//               rejected: 0,
//             },
//             totalCandidates: 0,
//           });
//         }
        
//         const pipeline = jobMap.get(app.jobId)!;
//         pipeline.totalCandidates++;
        
//         // Count by status
//         switch (app.status) {
//           case "Under Review":
//             pipeline.stages.underReview++;
//             break;
//           case "Review Completed":
//             pipeline.stages.reviewCompleted++;
//             break;
//           case "Interview Scheduled":
//             pipeline.stages.interviewScheduled++;
//             break;
//           case "Offer Extended":
//             pipeline.stages.offerExtended++;
//             break;
//           case "Hired":
//             pipeline.stages.hired++;
//             break;
//           case "Rejected":
//             pipeline.stages.rejected++;
//             break;
//         }
//       });
      
//       setPipelineData(Array.from(jobMap.values()));
//     } else {
//       setPipelineData([]);
//     }
//   };

//   useEffect(() => {
//     // Initial load after a tick
//     requestAnimationFrame(() => loadPipelineData());

//     // Refresh every 3 seconds to catch updates
//     const interval = setInterval(loadPipelineData, 3000);

//     // Also listen for storage events (for cross-tab updates)
//     window.addEventListener('storage', loadPipelineData);

//     return () => {
//       clearInterval(interval);
//       window.removeEventListener('storage', loadPipelineData);
//     };
//   }, []);

//   const handleLogout = () => {
//     localStorage.removeItem("userType");
//     router.push("/login");
//   };

//   return (
//     <>
//       <Navbar />
//       <main className="bg-gray-50 min-h-screen p-6">
//         <div className="max-w-7xl mx-auto">
//           {/* Welcome Header */}
//           <div className="mb-8 flex items-center justify-between">
//             <h1 className="text-2xl font-semibold text-gray-900">Welcome Aditya Raj</h1>
//             <Button variant="outline" onClick={handleLogout}>
//               Logout
//             </Button>
//           </div>

//           {/* Hiring Pipeline */}
//           <Card className="mb-6 shadow-sm">
//             <CardHeader className="border-b bg-white">
//               <div className="flex items-center justify-between">
//                 <div className="flex items-center space-x-2">
//                   <CardTitle className="text-lg font-semibold">Hiring Pipeline</CardTitle>
//                   <button className="p-1 hover:bg-gray-100 rounded">
//                     <Maximize2 className="h-4 w-4 text-gray-500" />
//                   </button>
//                 </div>
//                 <div className="flex items-center space-x-2">
//                   <Button variant="ghost" size="sm" className="text-sm">
//                     All Users <ChevronDown className="h-4 w-4 ml-1" />
//                   </Button>
//                   <Button variant="ghost" size="sm" className="text-sm">
//                     All Departments <ChevronDown className="h-4 w-4 ml-1" />
//                   </Button>
//                 </div>
//               </div>
//             </CardHeader>
//             <CardContent className="p-6">
//               {/* Pipeline Header */}
//               <div className="grid grid-cols-7 gap-2 mb-4 text-sm font-medium text-gray-600">
//                 <div className="col-span-1">Job Position</div>
//                 <div className="col-span-1 text-center">Under Review</div>
//                 <div className="col-span-1 text-center">Review Done</div>
//                 <div className="col-span-1 text-center">Interview</div>
//                 <div className="col-span-1 text-center">Offer</div>
//                 <div className="col-span-1 text-center">Hired</div>
//                 <div className="col-span-1 text-center">Rejected</div>
//               </div>

//               {/* Pipeline Items */}
//               <div className="space-y-3">
//                 {pipelineData.length === 0 ? (
//                   <div className="text-center text-gray-500 py-8">
//                     No applications yet. Candidates will appear here as they apply.
//                   </div>
//                 ) : (
//                   pipelineData.map((job) => (
//                     <div key={job.jobId} className="grid grid-cols-7 gap-2 items-center">
//                       <div className="col-span-1">
//                         <div className="flex items-center space-x-2">
//                           <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
//                             <User className="h-4 w-4 text-blue-600" />
//                           </div>
//                           <div>
//                             <div className="text-sm font-medium text-blue-600 hover:underline cursor-pointer">
//                               {job.jobTitle}
//                             </div>
//                             <div className="text-xs text-gray-500">{job.totalCandidates} candidates</div>
//                           </div>
//                         </div>
//                       </div>
                      
//                       {/* Under Review */}
//                       <div className="col-span-1 flex justify-center">
//                         {job.stages.underReview > 0 && (
//                           <div className="bg-yellow-100 border-2 border-yellow-300 rounded-lg px-3 py-2 text-center min-w-[60px]">
//                             <div className="text-base font-semibold text-yellow-700">{job.stages.underReview}</div>
//                           </div>
//                         )}
//                       </div>
                      
//                       {/* Review Completed */}
//                       <div className="col-span-1 flex justify-center">
//                         {job.stages.reviewCompleted > 0 && (
//                           <div className="bg-blue-100 border-2 border-blue-300 rounded-lg px-3 py-2 text-center min-w-[60px]">
//                             <div className="text-base font-semibold text-blue-700">{job.stages.reviewCompleted}</div>
//                           </div>
//                         )}
//                       </div>
                      
//                       {/* Interview Scheduled */}
//                       <div className="col-span-1 flex justify-center">
//                         {job.stages.interviewScheduled > 0 && (
//                           <div className="bg-blue-100 border-2 border-blue-300 rounded-lg px-3 py-2 text-center min-w-[60px]">
//                             <div className="text-base font-semibold text-blue-700">{job.stages.interviewScheduled}</div>
//                           </div>
//                         )}
//                       </div>
                      
//                       {/* Offer Extended */}
//                       <div className="col-span-1 flex justify-center">
//                         {job.stages.offerExtended > 0 && (
//                           <div className="bg-green-100 border-2 border-green-300 rounded-lg px-3 py-2 text-center min-w-[60px]">
//                             <div className="text-base font-semibold text-green-700">{job.stages.offerExtended}</div>
//                           </div>
//                         )}
//                       </div>
                      
//                       {/* Hired */}
//                       <div className="col-span-1 flex justify-center">
//                         {job.stages.hired > 0 && (
//                           <div className="bg-emerald-100 border-2 border-emerald-300 rounded-lg px-3 py-2 text-center min-w-[60px]">
//                             <div className="text-base font-semibold text-emerald-700">{job.stages.hired}</div>
//                           </div>
//                         )}
//                       </div>
                      
//                       {/* Rejected */}
//                       <div className="col-span-1 flex justify-center">
//                         {job.stages.rejected > 0 && (
//                           <div className="bg-red-100 border-2 border-red-300 rounded-lg px-3 py-2 text-center min-w-[60px]">
//                             <div className="text-base font-semibold text-red-700">{job.stages.rejected}</div>
//                           </div>
//                         )}
//                       </div>
//                     </div>
//                   ))
//                 )}
//               </div>
//             </CardContent>
//           </Card>

//           {/* Analytics Section */}
//           <div className="grid md:grid-cols-2 gap-6">
//             {/* Time-to-fill */}
//             <Card className="shadow-sm">
//               <CardHeader className="border-b bg-white">
//                 <div className="flex items-center justify-between">
//                   <div className="flex items-center space-x-2">
//                     <CardTitle className="text-lg font-semibold">Time-to-fill</CardTitle>
//                     <Clock className="h-4 w-4 text-gray-400" />
//                     <button className="p-1 hover:bg-gray-100 rounded">
//                       <Maximize2 className="h-4 w-4 text-gray-500" />
//                     </button>
//                   </div>
//                   <Button variant="ghost" size="sm" className="text-sm">
//                     All Users <ChevronDown className="h-4 w-4 ml-1" />
//                   </Button>
//                 </div>
//                 <div className="flex space-x-4 mt-3">
//                   <Badge variant="outline" className="rounded-full">
//                     Job Opening
//                   </Badge>
//                   <Badge variant="outline" className="text-gray-500 rounded-full">
//                     Department
//                   </Badge>
//                 </div>
//               </CardHeader>
//               <CardContent className="p-6">
//                 <div className="h-48 flex items-center justify-center text-gray-400">
//                   <div className="text-center">
//                     <div className="text-sm">No data available</div>
//                   </div>
//                 </div>
//               </CardContent>
//             </Card>

//             {/* Time-to-hire */}
//             <Card className="shadow-sm">
//               <CardHeader className="border-b bg-white">
//                 <div className="flex items-center justify-between">
//                   <div className="flex items-center space-x-2">
//                     <CardTitle className="text-lg font-semibold">Time-to-hire</CardTitle>
//                     <Clock className="h-4 w-4 text-gray-400" />
//                     <button className="p-1 hover:bg-gray-100 rounded">
//                       <Maximize2 className="h-4 w-4 text-gray-500" />
//                     </button>
//                   </div>
//                   <Button variant="ghost" size="sm" className="text-sm">
//                     All Users <ChevronDown className="h-4 w-4 ml-1" />
//                   </Button>
//                 </div>
//                 <div className="flex space-x-4 mt-3">
//                   <Badge variant="outline" className="rounded-full">
//                     Candidate
//                   </Badge>
//                   <Badge variant="outline" className="text-gray-500 rounded-full">
//                     Department
//                   </Badge>
//                 </div>
//               </CardHeader>
//               <CardContent className="p-6">
//                 <div className="h-48 flex items-center justify-center text-gray-400">
//                   <div className="text-center">
//                     <div className="text-sm">No data available</div>
//                   </div>
//                 </div>
//               </CardContent>
//             </Card>
//           </div>
//         </div>
//       </main>
//     </>
//   );
// }

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Maximize2, Clock, User, ChevronDown, Users, Plus, Trash2 } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";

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
  const [recruiters, setRecruiters] = useState<any[]>([]);
  const [isAddRecruiterOpen, setIsAddRecruiterOpen] = useState(false);
  const [recruiterForm, setRecruiterForm] = useState({ fullName: "", email: "", password: "" });
  const [recruiterError, setRecruiterError] = useState("");
  const [userRole, setUserRole] = useState("ADMIN");
  const [loggedInName, setLoggedInName] = useState("Admin");

  useEffect(() => {
    const userType = localStorage.getItem("userType");
    if (userType !== "admin" && userType !== "recruiter") {
      router.push("/login");
    }
    const role = localStorage.getItem("userRole") || "ADMIN";
    setUserRole(role);
    const name = localStorage.getItem("registeredName") || "Admin";
    setLoggedInName(name);
    if (role === "ADMIN") {
      loadRecruiters();
    }
  }, [router]);

  const loadRecruiters = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("http://localhost:3001/api/auth/recruiters", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setRecruiters(data);
      }
    } catch (err) {
      console.error("Failed to load recruiters:", err);
    }
  };

  const handleAddRecruiter = async () => {
    if (!recruiterForm.fullName || !recruiterForm.email || !recruiterForm.password) {
      setRecruiterError("All fields are required");
      return;
    }
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("http://localhost:3001/api/auth/recruiter/create", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(recruiterForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setRecruiterError(data.message || "Failed to create recruiter");
        return;
      }
      setRecruiters([...recruiters, data]);
      setIsAddRecruiterOpen(false);
      setRecruiterForm({ fullName: "", email: "", password: "" });
      setRecruiterError("");
      alert("Recruiter created successfully!");
    } catch (err) {
      setRecruiterError("Something went wrong");
    }
  };

  // const handleDeactivateRecruiter = async (id: string) => {
  //   if (!confirm("Deactivate this recruiter?")) return;
  //   try {
  //     const token = localStorage.getItem("token");
  //     await fetch(`http://localhost:3001/api/auth/recruiter/${id}/deactivate`, {
  //       method: "PATCH",
  //       headers: { Authorization: `Bearer ${token}` },
  //     });
  //     setRecruiters(recruiters.map(r => r.id === id ? { ...r, isActive: false } : r));
  //   } catch (err) {
  //     alert("Failed to deactivate recruiter");
  //   }
  // };
const handleDeactivateRecruiter = async (id: string, action: 'deactivate' | 'activate' | 'delete') => {
    const messages = {
      deactivate: "Deactivate this recruiter? They won't be able to login.",
      activate: "Activate this recruiter?",
      delete: "Permanently DELETE this recruiter? This cannot be undone."
    };
    if (!confirm(messages[action])) return;

    try {
      const token = localStorage.getItem("token");
      
      if (action === 'delete') {
        const res = await fetch(`http://localhost:3001/api/auth/recruiter/${id}/delete`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          setRecruiters(recruiters.filter(r => r.id !== id));
        } else {
          alert("Failed to delete recruiter");
        }
        return;
      }

      const res = await fetch(`http://localhost:3001/api/auth/recruiter/${id}/${action}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setRecruiters(recruiters.map(r =>
          r.id === id ? { ...r, isActive: action === 'activate' } : r
        ));
      } else {
        alert(`Failed to ${action} recruiter`);
      }
    } catch (err) {
      alert(`Failed to ${action} recruiter`);
    }
  };

  const loadPipelineData = () => {
    const applicationsData = localStorage.getItem("applications");
    const interviewsData = localStorage.getItem("interviews");
    if (applicationsData) {
      let applications: any[] = JSON.parse(applicationsData);
      if (interviewsData) {
        const interviews = JSON.parse(interviewsData);
        const candidatesWithInterviews = new Set(interviews.map((i: any) => i.candidateName));
        let needsUpdate = false;
        applications = applications.map((app) => {
          const candidateName = app.applicantName || app.name;
          if (app.status === "Interview Scheduled" && !candidatesWithInterviews.has(candidateName)) {
            needsUpdate = true;
            return { ...app, status: "Under Review" };
          }
          return app;
        });
        if (needsUpdate) localStorage.setItem("applications", JSON.stringify(applications));
      }
      const jobMap = new Map<string, JobPipeline>();
      applications.forEach((app) => {
        if (!jobMap.has(app.jobId)) {
          jobMap.set(app.jobId, {
            jobId: app.jobId,
            jobTitle: app.jobTitle,
            stages: { underReview: 0, reviewCompleted: 0, interviewScheduled: 0, offerExtended: 0, hired: 0, rejected: 0 },
            totalCandidates: 0,
          });
        }
        const pipeline = jobMap.get(app.jobId)!;
        pipeline.totalCandidates++;
        switch (app.status) {
          case "Under Review": pipeline.stages.underReview++; break;
          case "Review Completed": pipeline.stages.reviewCompleted++; break;
          case "Interview Scheduled": pipeline.stages.interviewScheduled++; break;
          case "Offer Extended": pipeline.stages.offerExtended++; break;
          case "Hired": pipeline.stages.hired++; break;
          case "Rejected": pipeline.stages.rejected++; break;
        }
      });
      setPipelineData(Array.from(jobMap.values()));
    } else {
      setPipelineData([]);
    }
  };

  useEffect(() => {
    requestAnimationFrame(() => loadPipelineData());
    const interval = setInterval(loadPipelineData, 3000);
    window.addEventListener('storage', loadPipelineData);
    return () => {
      clearInterval(interval);
      window.removeEventListener('storage', loadPipelineData);
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("userType");
    localStorage.removeItem("userRole");
    router.push("/login");
  };

  return (
    <>
      <Navbar />
      <main className="bg-gray-50 min-h-screen p-6">
        <div className="max-w-7xl mx-auto">
          {/* Welcome Header */}
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-gray-900">Welcome {loggedInName}</h1>
              <p className="text-sm text-gray-500 mt-1">
                Role: <span className="font-medium text-teal-600">{userRole === "ADMIN" ? "Administrator" : "Recruiter"}</span>
              </p>
            </div>
            <Button variant="outline" onClick={handleLogout}>Logout</Button>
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
                  <Button variant="ghost" size="sm" className="text-sm">All Users <ChevronDown className="h-4 w-4 ml-1" /></Button>
                  <Button variant="ghost" size="sm" className="text-sm">All Departments <ChevronDown className="h-4 w-4 ml-1" /></Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-7 gap-2 mb-4 text-sm font-medium text-gray-600">
                <div className="col-span-1">Job Position</div>
                <div className="col-span-1 text-center">Under Review</div>
                <div className="col-span-1 text-center">Review Done</div>
                <div className="col-span-1 text-center">Interview</div>
                <div className="col-span-1 text-center">Offer</div>
                <div className="col-span-1 text-center">Hired</div>
                <div className="col-span-1 text-center">Rejected</div>
              </div>
              <div className="space-y-3">
                {pipelineData.length === 0 ? (
                  <div className="text-center text-gray-500 py-8">No applications yet. Candidates will appear here as they apply.</div>
                ) : (
                  pipelineData.map((job) => (
                    <div key={job.jobId} className="grid grid-cols-7 gap-2 items-center">
                      <div className="col-span-1">
                        <div className="flex items-center space-x-2">
                          <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
                            <User className="h-4 w-4 text-blue-600" />
                          </div>
                          <div>
                            <div className="text-sm font-medium text-blue-600">{job.jobTitle}</div>
                            <div className="text-xs text-gray-500">{job.totalCandidates} candidates</div>
                          </div>
                        </div>
                      </div>
                      <div className="col-span-1 flex justify-center">
                        {job.stages.underReview > 0 && <div className="bg-yellow-100 border-2 border-yellow-300 rounded-lg px-3 py-2 text-center min-w-[60px]"><div className="text-base font-semibold text-yellow-700">{job.stages.underReview}</div></div>}
                      </div>
                      <div className="col-span-1 flex justify-center">
                        {job.stages.reviewCompleted > 0 && <div className="bg-blue-100 border-2 border-blue-300 rounded-lg px-3 py-2 text-center min-w-[60px]"><div className="text-base font-semibold text-blue-700">{job.stages.reviewCompleted}</div></div>}
                      </div>
                      <div className="col-span-1 flex justify-center">
                        {job.stages.interviewScheduled > 0 && <div className="bg-blue-100 border-2 border-blue-300 rounded-lg px-3 py-2 text-center min-w-[60px]"><div className="text-base font-semibold text-blue-700">{job.stages.interviewScheduled}</div></div>}
                      </div>
                      <div className="col-span-1 flex justify-center">
                        {job.stages.offerExtended > 0 && <div className="bg-green-100 border-2 border-green-300 rounded-lg px-3 py-2 text-center min-w-[60px]"><div className="text-base font-semibold text-green-700">{job.stages.offerExtended}</div></div>}
                      </div>
                      <div className="col-span-1 flex justify-center">
                        {job.stages.hired > 0 && <div className="bg-emerald-100 border-2 border-emerald-300 rounded-lg px-3 py-2 text-center min-w-[60px]"><div className="text-base font-semibold text-emerald-700">{job.stages.hired}</div></div>}
                      </div>
                      <div className="col-span-1 flex justify-center">
                        {job.stages.rejected > 0 && <div className="bg-red-100 border-2 border-red-300 rounded-lg px-3 py-2 text-center min-w-[60px]"><div className="text-base font-semibold text-red-700">{job.stages.rejected}</div></div>}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* Analytics */}
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="shadow-sm">
              <CardHeader className="border-b bg-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <CardTitle className="text-lg font-semibold">Time-to-fill</CardTitle>
                    <Clock className="h-4 w-4 text-gray-400" />
                  </div>
                  <Button variant="ghost" size="sm" className="text-sm">All Users <ChevronDown className="h-4 w-4 ml-1" /></Button>
                </div>
                <div className="flex space-x-4 mt-3">
                  <Badge variant="outline" className="rounded-full">Job Opening</Badge>
                  <Badge variant="outline" className="text-gray-500 rounded-full">Department</Badge>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                <div className="h-48 flex items-center justify-center text-gray-400"><div className="text-sm">No data available</div></div>
              </CardContent>
            </Card>
            <Card className="shadow-sm">
              <CardHeader className="border-b bg-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <CardTitle className="text-lg font-semibold">Time-to-hire</CardTitle>
                    <Clock className="h-4 w-4 text-gray-400" />
                  </div>
                  <Button variant="ghost" size="sm" className="text-sm">All Users <ChevronDown className="h-4 w-4 ml-1" /></Button>
                </div>
                <div className="flex space-x-4 mt-3">
                  <Badge variant="outline" className="rounded-full">Candidate</Badge>
                  <Badge variant="outline" className="text-gray-500 rounded-full">Department</Badge>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                <div className="h-48 flex items-center justify-center text-gray-400"><div className="text-sm">No data available</div></div>
              </CardContent>
            </Card>
          </div>

          {/* Manage Recruiters - Admin only */}
          {userRole === "ADMIN" && (
            <Card className="mt-6 shadow-sm">
              <CardHeader className="border-b bg-white">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Manage Recruiters
                  </CardTitle>
                  <Button onClick={() => setIsAddRecruiterOpen(true)} size="sm" className="bg-teal-600 hover:bg-teal-700">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Recruiter
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                {recruiters.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">No recruiters yet. Add one to get started.</p>
                ) : (
                  <div className="space-y-3">
                    {recruiters.map((recruiter) => (
                      <div key={recruiter.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border">
                        <div>
                          <p className="font-medium text-gray-900">{recruiter.fullName}</p>
                          <p className="text-sm text-gray-600">{recruiter.email}</p>
                          <p className="text-xs text-gray-400">Added {new Date(recruiter.createdAt).toLocaleDateString()}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge className={recruiter.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}>
                            {recruiter.isActive ? "Active" : "Inactive"}
                          </Badge>
                          {/* {recruiter.isActive && (
                            <Button variant="ghost" size="sm" onClick={() => handleDeactivateRecruiter(recruiter.id)}>
                              <Trash2 className="h-4 w-4 text-red-500" />
                            </Button>
                          )} */}
                          <div className="flex gap-1">
  {recruiter.isActive ? (
    <Button variant="ghost" size="sm" onClick={() => handleDeactivateRecruiter(recruiter.id, 'deactivate')} title="Deactivate">
      <span className="text-xs text-orange-600 font-medium">Deactivate</span>
    </Button>
  ) : (
    <Button variant="ghost" size="sm" onClick={() => handleDeactivateRecruiter(recruiter.id, 'activate')} title="Activate">
      <span className="text-xs text-green-600 font-medium">Activate</span>
    </Button>
  )}
  {/* <Button variant="ghost" size="sm" onClick={() => handleDeactivateRecruiter(recruiter.id, 'delete')} title="Delete permanently">
    <Trash2 className="h-4 w-4 text-red-500" />
  </Button> */}
</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </main>

      {/* Add Recruiter Dialog */}
      <Dialog open={isAddRecruiterOpen} onOpenChange={setIsAddRecruiterOpen}>
        <DialogContent className="max-w-md bg-white">
          <DialogHeader>
            <DialogTitle>Add New Recruiter</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label>Full Name *</Label>
              <Input placeholder="Recruiter's full name" value={recruiterForm.fullName} onChange={(e) => setRecruiterForm({ ...recruiterForm, fullName: e.target.value })} />
            </div>
            <div>
              <Label>Email *</Label>
              <Input type="email" placeholder="recruiter@company.com" value={recruiterForm.email} onChange={(e) => setRecruiterForm({ ...recruiterForm, email: e.target.value })} />
            </div>
            <div>
              <Label>Password *</Label>
              <Input type="password" placeholder="Min 6 characters" value={recruiterForm.password} onChange={(e) => setRecruiterForm({ ...recruiterForm, password: e.target.value })} />
            </div>
            {recruiterError && <p className="text-red-600 text-sm bg-red-50 p-3 rounded">{recruiterError}</p>}
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" onClick={() => { setIsAddRecruiterOpen(false); setRecruiterError(""); }}>Cancel</Button>
              <Button onClick={handleAddRecruiter} className="bg-teal-600 hover:bg-teal-700">Create Recruiter</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}