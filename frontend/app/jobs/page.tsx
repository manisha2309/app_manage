"use client";
import api from "@/lib/api";
import { useState, useEffect } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, MapPin, Calendar, Edit, Trash2, Eye, Users, Pause, Play } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RecruitmentCriteriaEditor, defaultCriteria, RecruitmentCriteria } from "@/components/RecruitmentCriteria";



export default function JobOpeningsPage() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [jobs, setJobs] = useState<any[]>([]);
  const [selectedJob, setSelectedJob] = useState<any>(null);
  const [editFormData, setEditFormData] = useState<any>({});
  const [recruitmentCriteria, setRecruitmentCriteria] = useState<RecruitmentCriteria>(defaultCriteria);
  const [formData, setFormData] = useState({
    postingTitle: "",
    title: "Developer",
    assignedRecruiter: "",
    targetDate: "",
    jobOpeningStatus: "In-progress",
    industry: "Computer",
    salary: "None",
    departmentName: "",
    hiringManager: "None",
    numPositions: "1",
    dateOpened: new Date().toISOString().split("T")[0],
    jobType: "Full time",
    workExperience: "None",
    requiredSkills: "",
    remoteJob: false,
    city: "",
    province: "",
    country: "-None-",
    postalCode: "",
    jobDescription: "",
  });
const [deleteJobId, setDeleteJobId] = useState<string | null>(null);
const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  // // Load jobs from localStorage on mount
  // useEffect(() => {
  //   const savedJobs = localStorage.getItem("jobOpenings");
  //   const savedApplications = localStorage.getItem("applications");
    
  //   if (savedJobs) {
  //     const jobsList = JSON.parse(savedJobs);
      
  //     // Calculate actual applicant count from applications and backfill isActive field
  //     if (savedApplications) {
  //       const applications = JSON.parse(savedApplications);
  //       const updatedJobs = jobsList.map((job: any) => {
  //         const applicantCount = applications.filter((app: any) => app.jobId === job.id).length;
  //         return { 
  //           ...job, 
  //           applicants: applicantCount,
  //           isActive: job.isActive !== undefined ? job.isActive : true, // Backfill for old jobs
  //           originalStatus: job.originalStatus || job.status,
  //         };
  //       });
  //       setJobs(updatedJobs);
  //       // Update localStorage with correct counts and backfilled fields
  //       localStorage.setItem("jobOpenings", JSON.stringify(updatedJobs));
  //     } else {
  //       const updatedJobs = jobsList.map((job: any) => ({
  //         ...job,
  //         isActive: job.isActive !== undefined ? job.isActive : true,
  //         originalStatus: job.originalStatus || job.status,
  //       }));
  //       setJobs(updatedJobs);
  //       localStorage.setItem("jobOpenings", JSON.stringify(updatedJobs));
  //     }
  //   }
  // }, []);
  useEffect(() => {
    const loadJobs = async () => {
      try {
        const apiJobs = await api.jobs.getAll(true);
        const formatted = apiJobs.map((job: any) => ({
          id: job.id,
          postingTitle: job.title,
          departmentName: job.department,
          location: job.location,
          jobType: job.type === 'FULL_TIME' ? 'Full time' : job.type,
          numPositions: job.numberOfPositions || 1,
          applicants: job._count?.applications || 0,
          status: job.status === 'IN_PROGRESS' ? 'In-progress' : job.status,
          isActive: job.isActive,
          originalStatus: job.status,
          dateOpened: job.createdAt,
          scoringCriteria: job.scoringCriteria,
          jobDescription: job.fullDescription,
          requiredSkills: job.requirements?.skills?.join(', ') || '',
          industry: job.industry || 'Computer',
          salary: job.ctcRange || 'None',
          remoteJob: job.location === 'Remote',
        }));
        setJobs(formatted);
      } catch (err) {
        console.error('Failed to load jobs from API, trying localStorage:', err);
        const savedJobs = localStorage.getItem("jobOpenings");
        if (savedJobs) setJobs(JSON.parse(savedJobs));
      }
    };
    loadJobs();
  }, []);

  
  
const handleCreateJob = async () => {
    if (!formData.postingTitle || !formData.departmentName) {
      alert("Please fill in required fields (Posting Title and Department Name)");
      return;
    }

    try {
      const created = await api.jobs.create({
        title: formData.postingTitle,
        department: formData.departmentName,
        location: formData.remoteJob ? "Remote" : `${formData.city}, ${formData.province}`,
        type: formData.jobType === 'Full time' ? 'FULL_TIME' : formData.jobType.toUpperCase() as any,
        shortDescription: formData.jobDescription || formData.postingTitle,
        fullDescription: formData.jobDescription || formData.postingTitle,
        requirements: {
          skills: formData.requiredSkills ? formData.requiredSkills.split(',').map((s: string) => s.trim()) : [],
          experience: formData.workExperience,
          education: '',
        },
        ctcRange: formData.salary !== 'None' ? formData.salary : null,
        isActive: true,
        industry: formData.industry,
        scoringCriteria: recruitmentCriteria,
        createdById: '',
      } as any);

      const newJob = {
        id: created.id,
        postingTitle: created.title,
        departmentName: created.department,
        location: created.location,
        jobType: formData.jobType,
        numPositions: formData.numPositions,
        applicants: 0,
        status: formData.jobOpeningStatus,
        isActive: true,
        originalStatus: formData.jobOpeningStatus,
        dateOpened: created.createdAt,
        scoringCriteria: recruitmentCriteria,
        jobDescription: formData.jobDescription,
        requiredSkills: formData.requiredSkills,
        industry: formData.industry,
        salary: formData.salary,
        remoteJob: formData.remoteJob,
      };

      setJobs([...jobs, newJob]);
      setIsCreateDialogOpen(false);
      setFormData({
        postingTitle: "",
        title: "Developer",
        assignedRecruiter: "",
        targetDate: "",
        jobOpeningStatus: "In-progress",
        industry: "Computer",
        salary: "None",
        departmentName: "",
        hiringManager: "None",
        numPositions: "1",
        dateOpened: new Date().toISOString().split("T")[0],
        jobType: "Full time",
        workExperience: "None",
        requiredSkills: "",
        remoteJob: false,
        city: "",
        province: "",
        country: "-None-",
        postalCode: "",
        jobDescription: "",
      });
      // Save questions if any
if ((formData as any).questions?.length > 0) {
  try {
    const token = localStorage.getItem("token");
    await fetch(`http://localhost:3001/api/jobs/${created.id}/questions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ questions: (formData as any).questions }),
    });
  } catch (err) {
    console.error('Failed to save questions:', err);
  }
}
      setRecruitmentCriteria(defaultCriteria);

    } catch (err) {
      console.error('Failed to save job:', err);
      alert('Failed to save job. Please try again.');
    }
  };
  //
const handleDeleteClick = (id: any) => {
    setDeleteJobId(id);
    setIsDeleteDialogOpen(true);
  };

const handleDeleteJob = async () => {
    if (!deleteJobId) return;
    setIsDeleteDialogOpen(false);
    
    try {
      const token = localStorage.getItem("token");
      
      const appsRes = await fetch(`http://localhost:3001/api/applications/job/${deleteJobId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (appsRes.ok) {
        const apps = await appsRes.json();
        for (const app of apps) {
          await fetch(`http://localhost:3001/api/applications/${app.id}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
          });
        }
      }

      await api.jobs.delete(deleteJobId);
      setJobs(prev => prev.filter(job => job.id !== deleteJobId));

      const cachedApps = localStorage.getItem('applications');
      if (cachedApps) {
        const apps = JSON.parse(cachedApps);
        localStorage.setItem('applications', JSON.stringify(
          apps.filter((a: any) => a.jobId !== deleteJobId)
        ));
      }
      setDeleteJobId(null);
    } catch (err) {
      console.error('Failed to delete job:', err);
      alert('Failed to delete job. Please try again.');
    }
  };
  // const handleTogglePauseJob = (id: number) => {
  //   const updatedJobs = jobs.map(job => {
  //     if (job.id === id) {
  //       const newIsActive = !job.isActive;
  //       return { 
  //         ...job, 
  //         isActive: newIsActive,
  //         status: newIsActive ? job.originalStatus || 'In-progress' : 'Paused'
  //       };
  //     }
  //     return job;
  //   });
  //   setJobs(updatedJobs);
  //   localStorage.setItem("jobOpenings", JSON.stringify(updatedJobs));
  // };
  const handleTogglePauseJob = async (id: any) => {
    const job = jobs.find(j => j.id === id);
    if (!job) return;
    const newIsActive = !job.isActive;
    try {
      await api.jobs.update(id, { isActive: newIsActive });
    } catch (err) {
      console.error('Failed to update job status:', err);
    }
    const updatedJobs = jobs.map(j => {
      if (j.id === id) {
        return { ...j, isActive: newIsActive, status: newIsActive ? j.originalStatus || 'In-progress' : 'Paused' };
      }
      return j;
    });
    setJobs(updatedJobs);
  };
  const handleViewJob = (job: any) => {
    setSelectedJob(job);
    setIsViewDialogOpen(true);
  };

  const handleEditJob = (job: any) => {
    setEditFormData(job);
    setSelectedJob(job);
    // Load recruitment criteria or use default
    setRecruitmentCriteria(job.scoringCriteria || defaultCriteria);
    setIsEditDialogOpen(true);
  };

  const handleUpdateJob = () => {
    if (!editFormData.postingTitle || !editFormData.departmentName) {
      alert("Please fill in required fields (Posting Title and Department Name)");
      return;
    }

    const updatedJob = {
      ...editFormData,
      location: editFormData.remoteJob ? "Remote" : `${editFormData.city}, ${editFormData.province}`,
      scoringCriteria: recruitmentCriteria, // Save updated recruitment criteria
    };

    const updatedJobs = jobs.map(job => job.id === updatedJob.id ? updatedJob : job);
    setJobs(updatedJobs);
    localStorage.setItem("jobOpenings", JSON.stringify(updatedJobs));
    setIsEditDialogOpen(false);
  };

  const filteredJobs = jobs.filter(job => {
    const matchesSearch = job.postingTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         job.departmentName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  return (
    <>
      <Navbar />
      <main className="bg-gray-50 min-h-screen p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-semibold text-gray-900">Job Openings</h1>
              <p className="text-gray-600 mt-1">Manage all job postings</p>
            </div>
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-blue-600 hover:bg-blue-700">
                  <Plus className="h-4 w-4 mr-2" />
                  Create Job Opening
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto bg-white">
                <DialogHeader>
                  <DialogTitle className="text-xl text-gray-900">Create Job Opening</DialogTitle>
                </DialogHeader>
                <div className="space-y-6 mt-4">
                  {/* Job Opening Information */}
                  <div>
                    <h3 className="font-semibold text-lg mb-4 text-gray-900">Job Opening Information</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="postingTitle">
                          Posting Title <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id="postingTitle"
                          value={formData.postingTitle}
                          onChange={(e) => setFormData({ ...formData, postingTitle: e.target.value })}
                          placeholder="Engineer"
                        />
                      </div>
                      <div>
                        <Label htmlFor="departmentName">
                          Department Name <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id="departmentName"
                          value={formData.departmentName}
                          onChange={(e) => setFormData({ ...formData, departmentName: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="title">Title</Label>
                        <select
                          id="title"
                          className="w-full h-10 px-3 border rounded-md bg-white text-gray-900"
                          value={formData.title}
                          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        >
                          <option value="Developer">Developer</option>
                          <option value="Manager">Manager</option>
                          <option value="Designer">Designer</option>
                          <option value="Analyst">Analyst</option>
                        </select>
                      </div>
                      <div>
                        <Label htmlFor="hiringManager">Hiring Manager</Label>
                        <select
                          id="hiringManager"
                          className="w-full h-10 px-3 border rounded-md bg-white text-gray-900"
                          value={formData.hiringManager}
                          onChange={(e) => setFormData({ ...formData, hiringManager: e.target.value })}
                        >
                          <option value="None">None</option>
                          <option value="John Smith">John Smith</option>
                          <option value="Jane Doe">Jane Doe</option>
                        </select>
                      </div>
                      <div>
                        <Label htmlFor="assignedRecruiter">Assigned Recruiter(s)</Label>
                        <Input
                          id="assignedRecruiter"
                          value={formData.assignedRecruiter}
                          onChange={(e) => setFormData({ ...formData, assignedRecruiter: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="numPositions">
                          Number of Positions <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id="numPositions"
                          type="number"
                          value={formData.numPositions}
                          onChange={(e) => setFormData({ ...formData, numPositions: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="targetDate">
                          Target Date <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id="targetDate"
                          type="date"
                          value={formData.targetDate}
                          onChange={(e) => setFormData({ ...formData, targetDate: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="dateOpened">Date Opened</Label>
                        <Input
                          id="dateOpened"
                          type="date"
                          value={formData.dateOpened}
                          onChange={(e) => setFormData({ ...formData, dateOpened: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="jobOpeningStatus">Job Opening Status</Label>
                        <select
                          id="jobOpeningStatus"
                          className="w-full h-10 px-3 border rounded-md bg-white text-gray-900"
                          value={formData.jobOpeningStatus}
                          onChange={(e) => setFormData({ ...formData, jobOpeningStatus: e.target.value })}
                        >
                          <option value="In-progress">In-progress</option>
                          <option value="Active">Active</option>
                          <option value="On-hold">On-hold</option>
                          <option value="Closed">Closed</option>
                        </select>
                      </div>
                      <div>
                        <Label htmlFor="jobType">Job Type</Label>
                        <select
                          id="jobType"
                          className="w-full h-10 px-3 border rounded-md bg-white text-gray-900"
                          value={formData.jobType}
                          onChange={(e) => setFormData({ ...formData, jobType: e.target.value })}
                        >
                          <option value="Full time">Full time</option>
                          <option value="Part time">Part time</option>
                          <option value="Contract">Contract</option>
                          <option value="Internship">Internship</option>
                        </select>
                      </div>
                      <div>
                        <Label htmlFor="industry">
                          Industry <span className="text-red-500">*</span>
                        </Label>
                        <select
                          id="industry"
                          className="w-full h-10 px-3 border rounded-md bg-white text-gray-900"
                          value={formData.industry}
                          onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                        >
                          <option value="Computer">Computer</option>
                          <option value="Technology">Technology</option>
                          <option value="Healthcare">Healthcare</option>
                          <option value="Finance">Finance</option>
                        </select>
                      </div>
                      <div>
                        <Label htmlFor="workExperience">Work Experience</Label>
                        <select
                          id="workExperience"
                          className="w-full h-10 px-3 border rounded-md bg-white text-gray-900"
                          value={formData.workExperience}
                          onChange={(e) => setFormData({ ...formData, workExperience: e.target.value })}
                        >
                          <option value="None">None</option>
                          <option value="0-1 years">0-1 years</option>
                          <option value="1-3 years">1-3 years</option>
                          <option value="3-5 years">3-5 years</option>
                          <option value="5+ years">5+ years</option>
                        </select>
                      </div>
                      <div>
                        <Label htmlFor="salary">Salary</Label>
                        <select
                          id="salary"
                          className="w-full h-10 px-3 border rounded-md bg-white text-gray-900"
                          value={formData.salary}
                          onChange={(e) => setFormData({ ...formData, salary: e.target.value })}
                        >
                          <option value="None">None</option>
                          <option value="$50k - $80k">$50k - $80k</option>
                          <option value="$80k - $120k">$80k - $120k</option>
                          <option value="$120k - $160k">$120k - $160k</option>
                          <option value="$160k+">$160k+</option>
                        </select>
                      </div>
                      <div>
                        <Label htmlFor="requiredSkills">Required Skills</Label>
                        <Input
                          id="requiredSkills"
                          value={formData.requiredSkills}
                          onChange={(e) => setFormData({ ...formData, requiredSkills: e.target.value })}
                          placeholder="Search and add skills"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Address Information */}
                  <div>
                    <h3 className="font-semibold text-lg mb-4 text-gray-900">Address Information</h3>
                    <div className="flex items-center gap-2 mb-4">
                      <input
                        type="checkbox"
                        id="remoteJob"
                        checked={formData.remoteJob}
                        onChange={(e) => setFormData({ ...formData, remoteJob: e.target.checked })}
                      />
                      <Label htmlFor="remoteJob" className="cursor-pointer">
                        Remote Job
                      </Label>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="city">City</Label>
                        <Input
                          id="city"
                          value={formData.city}
                          onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                          disabled={formData.remoteJob}
                        />
                      </div>
                      <div>
                        <Label htmlFor="province">Province</Label>
                        <Input
                          id="province"
                          value={formData.province}
                          onChange={(e) => setFormData({ ...formData, province: e.target.value })}
                          disabled={formData.remoteJob}
                        />
                      </div>
                      <div>
                        <Label htmlFor="country">Country</Label>
                        <select
                          id="country"
                          className="w-full h-10 px-3 border rounded-md bg-white text-gray-900"
                          value={formData.country}
                          onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                          disabled={formData.remoteJob}
                        >
                          <option value="-None-">-None-</option>
                          <option value="United States">United States</option>
                          <option value="Canada">Canada</option>
                          <option value="United Kingdom">United Kingdom</option>
                        </select>
                      </div>
                      <div>
                        <Label htmlFor="postalCode">Postal Code</Label>
                        <Input
                          id="postalCode"
                          value={formData.postalCode}
                          onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                          disabled={formData.remoteJob}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Description Information */}
                  <div>
                    <h3 className="font-semibold text-lg mb-4 text-gray-900">Description Information</h3>
                    <div>
                      <Label htmlFor="jobDescription">Job Description</Label>
                      <textarea
                        id="jobDescription"
                        className="w-full min-h-[150px] px-3 py-2 border rounded-md bg-white text-gray-900"
                        value={formData.jobDescription}
                        onChange={(e) => setFormData({ ...formData, jobDescription: e.target.value })}
                        placeholder="Enter job description, responsibilities, and requirements..."
                      />
                      <div className="text-xs text-gray-500 mt-1">32,000 characters</div>
                      {/* Job Questions Section */}
<div className="mt-6">
  <h3 className="font-semibold text-lg mb-4 text-gray-900">Application Questions</h3>
  <p className="text-sm text-gray-500 mb-4">Add questions candidates must answer when applying to this job.</p>
  
  {(formData as any).questions?.map((q: any, index: number) => (
    <div key={index} className="border rounded-lg p-4 mb-3 bg-gray-50">
      <div className="flex justify-between items-start gap-3">
        <div className="flex-1 space-y-2">
          <Input
            value={q.question}
            onChange={(e) => {
              const updated = [...((formData as any).questions || [])];
              updated[index] = { ...updated[index], question: e.target.value };
              setFormData({ ...formData, questions: updated } as any);
            }}
            placeholder="Enter your question..."
            className="bg-white"
          />
          <div className="flex items-center gap-4">
            <select
              value={q.questionType}
              onChange={(e) => {
                const updated = [...((formData as any).questions || [])];
                updated[index] = { ...updated[index], questionType: e.target.value };
                setFormData({ ...formData, questions: updated } as any);
              }}
              className="h-9 px-3 border rounded-md bg-white text-sm text-gray-900"
            >
              <option value="TEXT">Text Answer</option>
              <option value="YES_NO">Yes / No</option>
              <option value="MULTIPLE_CHOICE">Multiple Choice</option>
            </select>
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={q.isRequired}
                onChange={(e) => {
                  const updated = [...((formData as any).questions || [])];
                  updated[index] = { ...updated[index], isRequired: e.target.checked };
                  setFormData({ ...formData, questions: updated } as any);
                }}
              />
              Required
            </label>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            const updated = ((formData as any).questions || []).filter((_: any, i: number) => i !== index);
            setFormData({ ...formData, questions: updated } as any);
          }}
          className="text-red-500 hover:text-red-700"
        >
          Remove
        </Button>
      </div>
    </div>
  ))}
  
  <Button
    type="button"
    variant="outline"
    onClick={() => {
      const current = (formData as any).questions || [];
      setFormData({
        ...formData,
        questions: [...current, { question: '', questionType: 'TEXT', isRequired: false }]
      } as any);
    }}
    className="w-full border-dashed"
  >
    + Add Question
  </Button>
</div>
                    </div>
                  </div>

                  {/* Recruitment Criteria */}
                  <div>
                    <RecruitmentCriteriaEditor 
                      criteria={recruitmentCriteria} 
                      onChange={setRecruitmentCriteria} 
                    />
                  </div>

                  {/* Action Buttons */}
                  <div className="flex justify-end gap-3 pt-4 border-t">
                    <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleCreateJob} className="bg-blue-600 hover:bg-blue-700">
                      Save and Publish
                    </Button>
                    <Button onClick={handleCreateJob}>Save</Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Search Bar */}
          <Card className="mb-6 shadow-sm">
            <CardContent className="p-4">
              <div className="flex gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <Input
                    type="text"
                    placeholder="Search by job title or department..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Job Openings Table */}
          <Card className="shadow-sm">
            <CardHeader className="border-b bg-white">
              <CardTitle className="text-lg font-semibold">
                All Job Openings ({jobs.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-600">
                        Posting Title
                      </th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-600">
                        Department
                      </th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-600">
                        Location
                      </th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-600">
                        Type
                      </th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-600">
                        Positions
                      </th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-600">
                        Applicants
                      </th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-600">
                        Status
                      </th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-600">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y">
                    {filteredJobs.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                          <div className="flex flex-col items-center">
                            <Users className="h-12 w-12 text-gray-300 mb-3" />
                            <p className="text-lg font-medium mb-1">No job openings yet</p>
                            <p className="text-sm">Create your first job opening to get started</p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      filteredJobs.map((job) => (
                        <tr key={job.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4">
                            <div className="font-medium text-blue-600 hover:underline cursor-pointer">
                              {job.postingTitle}
                            </div>
                            <div className="text-xs text-gray-500 flex items-center mt-1">
                              <Calendar className="h-3 w-3 mr-1" />
                              Opened {new Date(job.dateOpened).toLocaleDateString()}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm">{job.departmentName}</td>
                          <td className="px-6 py-4 text-sm">
                            <div className="flex items-center">
                              <MapPin className="h-4 w-4 mr-1 text-gray-400" />
                              {job.location}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm">
                            <Badge variant="outline">{job.jobType}</Badge>
                          </td>
                          <td className="px-6 py-4 text-sm font-medium">{job.numPositions}</td>
                          <td className="px-6 py-4 text-sm">
                            <div className="flex items-center">
                              <Users className="h-4 w-4 mr-1 text-gray-400" />
                              <span className="text-blue-600 font-medium">{job.applicants}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <Badge className={job.isActive === false ? "bg-gray-100 text-gray-700" : "bg-yellow-100 text-yellow-700"}>
                              {job.isActive === false ? "Paused" : job.status}
                            </Badge>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                onClick={() => handleTogglePauseJob(job.id)}
                                title={job.isActive === false ? "Resume job" : "Pause job"}
                              >
                                {job.isActive === false ? (
                                  <Play className="h-4 w-4 text-green-600" />
                                ) : (
                                  <Pause className="h-4 w-4 text-orange-600" />
                                )}
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => handleViewJob(job)}>
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => handleEditJob(job)}>
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => handleDeleteClick(job.id)}>
  <Trash2 className="h-4 w-4 text-red-500" />
</Button>
                              {/* <Button variant="ghost" size="sm" onClick={() => handleDeleteJob(job.id)}>
                                <Trash2 className="h-4 w-4 text-red-500" />
                              </Button> */}
                              {/* <Button variant="ghost" size="sm" onClick={() => { console.log('DELETE CLICKED', job.id); handleDeleteJob(job.id); }}>
  <Trash2 className="h-4 w-4 text-red-500" />
</Button> */}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* View Job Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-3xl bg-white text-gray-900 max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-gray-900">Job Opening Details</DialogTitle>
          </DialogHeader>
          {selectedJob && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-gray-700">Posting Title</Label>
                  <p className="text-sm font-medium text-gray-900 mt-1">{selectedJob.postingTitle}</p>
                </div>
                <div>
                  <Label className="text-gray-700">Department</Label>
                  <p className="text-sm text-gray-900 mt-1">{selectedJob.departmentName}</p>
                </div>
                <div>
                  <Label className="text-gray-700">Job Type</Label>
                  <p className="text-sm text-gray-900 mt-1">{selectedJob.jobType}</p>
                </div>
                <div>
                  <Label className="text-gray-700">Number of Positions</Label>
                  <p className="text-sm text-gray-900 mt-1">{selectedJob.numPositions}</p>
                </div>
                <div>
                  <Label className="text-gray-700">Status</Label>
                  <p className="text-sm text-gray-900 mt-1">{selectedJob.status}</p>
                </div>
                <div>
                  <Label className="text-gray-700">Date Opened</Label>
                  <p className="text-sm text-gray-900 mt-1">{new Date(selectedJob.dateOpened).toLocaleDateString()}</p>
                </div>
                <div>
                  <Label className="text-gray-700">Location</Label>
                  <p className="text-sm text-gray-900 mt-1">{selectedJob.location}</p>
                </div>
                <div>
                  <Label className="text-gray-700">Salary</Label>
                  <p className="text-sm text-gray-900 mt-1">{selectedJob.salary}</p>
                </div>
                <div>
                  <Label className="text-gray-700">Work Experience</Label>
                  <p className="text-sm text-gray-900 mt-1">{selectedJob.workExperience}</p>
                </div>
                <div>
                  <Label className="text-gray-700">Industry</Label>
                  <p className="text-sm text-gray-900 mt-1">{selectedJob.industry}</p>
                </div>
              </div>
              {selectedJob.requiredSkills && (
                <div>
                  <Label className="text-gray-700">Required Skills</Label>
                  <p className="text-sm text-gray-900 mt-1">{selectedJob.requiredSkills}</p>
                </div>
              )}
              {selectedJob.jobDescription && (
                <div>
                  <Label className="text-gray-700">Job Description</Label>
                  <p className="text-sm text-gray-900 mt-1 whitespace-pre-wrap">{selectedJob.jobDescription}</p>
                </div>
              )}
              {selectedJob.scoringCriteria && (
                <div className="mt-6">
                  <Label className="text-gray-700 text-lg font-semibold">Recruitment Scoring Criteria</Label>
                  <div className="mt-3 space-y-4">
                    {/* Education */}
                    {selectedJob.scoringCriteria.education?.enabled && (
                      <div className="border rounded-lg p-4 bg-purple-50">
                        <h4 className="font-semibold text-purple-900 mb-2">Education Background</h4>
                        <div className="space-y-1 text-sm">
                          <div className="flex justify-between">
                            <span>Tier 1 Colleges ({selectedJob.scoringCriteria.education.tier1Colleges.examples})</span>
                            <span className="font-semibold">{selectedJob.scoringCriteria.education.tier1Colleges.weight} pts</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Tier 2 Colleges ({selectedJob.scoringCriteria.education.tier2Colleges.examples})</span>
                            <span className="font-semibold">{selectedJob.scoringCriteria.education.tier2Colleges.weight} pts</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Tier 3 Colleges ({selectedJob.scoringCriteria.education.tier3Colleges.examples})</span>
                            <span className="font-semibold">{selectedJob.scoringCriteria.education.tier3Colleges.weight} pts</span>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {/* Experience */}
                    {selectedJob.scoringCriteria.experience?.enabled && (
                      <div className="border rounded-lg p-4 bg-blue-50">
                        <h4 className="font-semibold text-blue-900 mb-2">Work Experience</h4>
                        <div className="space-y-1 text-sm">
                          <div className="flex justify-between">
                            <span>Minimum Years</span>
                            <span className="font-semibold">{selectedJob.scoringCriteria.experience.minYears} years</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Points Per Year</span>
                            <span className="font-semibold">{selectedJob.scoringCriteria.experience.pointsPerYear} pts</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Maximum Points</span>
                            <span className="font-semibold">{selectedJob.scoringCriteria.experience.maxPoints} pts</span>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {/* Projects */}
                    {selectedJob.scoringCriteria.projects?.enabled && (
                      <div className="border rounded-lg p-4 bg-green-50">
                        <h4 className="font-semibold text-green-900 mb-2">Projects & Portfolio</h4>
                        <div className="space-y-1 text-sm">
                          <div className="flex justify-between">
                            <span>GitHub Verified Projects</span>
                            <span className="font-semibold">{selectedJob.scoringCriteria.projects.githubVerified.weight} pts</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Original Projects</span>
                            <span className="font-semibold">{selectedJob.scoringCriteria.projects.originalProjects.weight} pts</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Tutorial Projects</span>
                            <span className="font-semibold text-red-600">{selectedJob.scoringCriteria.projects.tutorialProjects.penalty} pts</span>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {/* Required Skills */}
                    {selectedJob.scoringCriteria.skills?.enabled && selectedJob.scoringCriteria.skills.requiredSkills?.length > 0 && (
                      <div className="border rounded-lg p-4 bg-yellow-50">
                        <h4 className="font-semibold text-yellow-900 mb-2">Required Skills</h4>
                        <div className="space-y-1 text-sm">
                          {selectedJob.scoringCriteria.skills.requiredSkills.map((skill: any, idx: number) => (
                            <div key={idx} className="flex justify-between">
                              <span>{skill.skill}</span>
                              <span className="font-semibold">{skill.weight} pts</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {/* Custom Criteria */}
                    {selectedJob.scoringCriteria.customCriteria?.length > 0 && (
                      <div className="border rounded-lg p-4 bg-orange-50">
                        <h4 className="font-semibold text-orange-900 mb-2">Custom Criteria</h4>
                        <div className="space-y-2 text-sm">
                          {selectedJob.scoringCriteria.customCriteria.map((custom: any, idx: number) => (
                            <div key={idx} className="border-b pb-2 last:border-0">
                              <div className="flex justify-between font-semibold">
                                <span>{custom.name}</span>
                                <span>{custom.weight} pts</span>
                              </div>
                              {custom.description && (
                                <p className="text-gray-600 text-xs mt-1">{custom.description}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Job Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-4xl bg-white text-gray-900 max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-gray-900">Edit Job Opening</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-gray-900">Posting Title *</Label>
                <Input
                  value={editFormData.postingTitle || ""}
                  onChange={(e) => setEditFormData({ ...editFormData, postingTitle: e.target.value })}
                  className="bg-white text-gray-900"
                  placeholder="e.g. Senior Software Engineer"
                />
              </div>
              <div>
                <Label className="text-gray-900">Title</Label>
                <select
                  value={editFormData.title || "Developer"}
                  onChange={(e) => setEditFormData({ ...editFormData, title: e.target.value })}
                  className="flex h-10 w-full rounded-md border border-input bg-white text-gray-900 px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="Developer">Developer</option>
                  <option value="Manager">Manager</option>
                  <option value="Designer">Designer</option>
                  <option value="Analyst">Analyst</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-gray-900">Department Name *</Label>
                <Input
                  value={editFormData.departmentName || ""}
                  onChange={(e) => setEditFormData({ ...editFormData, departmentName: e.target.value })}
                  className="bg-white text-gray-900"
                  placeholder="e.g. Engineering"
                />
              </div>
              <div>
                <Label className="text-gray-900">Assigned Recruiter</Label>
                <Input
                  value={editFormData.assignedRecruiter || ""}
                  onChange={(e) => setEditFormData({ ...editFormData, assignedRecruiter: e.target.value })}
                  className="bg-white text-gray-900"
                  placeholder="Recruiter name"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-gray-900">Target Date</Label>
                <Input
                  type="date"
                  value={editFormData.targetDate || ""}
                  onChange={(e) => setEditFormData({ ...editFormData, targetDate: e.target.value })}
                  className="bg-white text-gray-900"
                />
              </div>
              <div>
                <Label className="text-gray-900">Job Opening Status</Label>
                <select
                  value={editFormData.jobOpeningStatus || "In-progress"}
                  onChange={(e) => setEditFormData({ ...editFormData, jobOpeningStatus: e.target.value })}
                  className="flex h-10 w-full rounded-md border border-input bg-white text-gray-900 px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="In-progress">In-progress</option>
                  <option value="Open">Open</option>
                  <option value="On-hold">On-hold</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-gray-900">Number of Positions</Label>
                <Input
                  type="number"
                  min="1"
                  value={editFormData.numPositions || "1"}
                  onChange={(e) => setEditFormData({ ...editFormData, numPositions: e.target.value })}
                  className="bg-white text-gray-900"
                />
              </div>
              <div>
                <Label className="text-gray-900">Job Type</Label>
                <select
                  value={editFormData.jobType || "Full time"}
                  onChange={(e) => setEditFormData({ ...editFormData, jobType: e.target.value })}
                  className="flex h-10 w-full rounded-md border border-input bg-white text-gray-900 px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="Full time">Full time</option>
                  <option value="Part time">Part time</option>
                  <option value="Contract">Contract</option>
                  <option value="Internship">Internship</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-gray-900">Industry</Label>
                <select
                  value={editFormData.industry || "Computer"}
                  onChange={(e) => setEditFormData({ ...editFormData, industry: e.target.value })}
                  className="flex h-10 w-full rounded-md border border-input bg-white text-gray-900 px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="Computer">Computer</option>
                  <option value="Finance">Finance</option>
                  <option value="Healthcare">Healthcare</option>
                  <option value="Education">Education</option>
                </select>
              </div>
              <div>
                <Label className="text-gray-900">Salary</Label>
                <Input
                  value={editFormData.salary || ""}
                  onChange={(e) => setEditFormData({ ...editFormData, salary: e.target.value })}
                  className="bg-white text-gray-900"
                  placeholder="e.g. $80,000 - $120,000"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-gray-900">Work Experience</Label>
                <select
                  value={editFormData.workExperience || "None"}
                  onChange={(e) => setEditFormData({ ...editFormData, workExperience: e.target.value })}
                  className="flex h-10 w-full rounded-md border border-input bg-white text-gray-900 px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="None">None</option>
                  <option value="0-2 years">0-2 years</option>
                  <option value="2-5 years">2-5 years</option>
                  <option value="5+ years">5+ years</option>
                </select>
              </div>
              <div>
                <Label className="text-gray-900">Hiring Manager</Label>
                <Input
                  value={editFormData.hiringManager || ""}
                  onChange={(e) => setEditFormData({ ...editFormData, hiringManager: e.target.value })}
                  className="bg-white text-gray-900"
                  placeholder="Manager name"
                />
              </div>
            </div>

            <div>
              <Label className="text-gray-900">Required Skills</Label>
              <Input
                value={editFormData.requiredSkills || ""}
                onChange={(e) => setEditFormData({ ...editFormData, requiredSkills: e.target.value })}
                className="bg-white text-gray-900"
                placeholder="e.g. React, Node.js, TypeScript"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="edit-remote"
                  checked={editFormData.remoteJob || false}
                  onChange={(e) => setEditFormData({ ...editFormData, remoteJob: e.target.checked })}
                  className="mr-2"
                />
                <Label htmlFor="edit-remote" className="text-gray-900">Remote Job</Label>
              </div>
            </div>

            {!editFormData.remoteJob && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-gray-900">City</Label>
                  <Input
                    value={editFormData.city || ""}
                    onChange={(e) => setEditFormData({ ...editFormData, city: e.target.value })}
                    className="bg-white text-gray-900"
                    placeholder="City"
                  />
                </div>
                <div>
                  <Label className="text-gray-900">Province/State</Label>
                  <Input
                    value={editFormData.province || ""}
                    onChange={(e) => setEditFormData({ ...editFormData, province: e.target.value })}
                    className="bg-white text-gray-900"
                    placeholder="Province/State"
                  />
                </div>
                <div>
                  <Label className="text-gray-900">Country</Label>
                  <Input
                    value={editFormData.country || ""}
                    onChange={(e) => setEditFormData({ ...editFormData, country: e.target.value })}
                    className="bg-white text-gray-900"
                    placeholder="Country"
                  />
                </div>
                <div>
                  <Label className="text-gray-900">Postal Code</Label>
                  <Input
                    value={editFormData.postalCode || ""}
                    onChange={(e) => setEditFormData({ ...editFormData, postalCode: e.target.value })}
                    className="bg-white text-gray-900"
                    placeholder="Postal Code"
                  />
                </div>
              </div>
            )}

            <div>
              <Label className="text-gray-900">Job Description</Label>
              <textarea
                value={editFormData.jobDescription || ""}
                onChange={(e) => setEditFormData({ ...editFormData, jobDescription: e.target.value })}
                className="flex min-h-[120px] w-full rounded-md border border-input bg-white text-gray-900 px-3 py-2 text-sm ring-offset-background placeholder:text-gray-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                placeholder="Enter detailed job description..."
              />
            </div>

            {/* Recruitment Criteria Editor */}
            <div className="mt-6">
              <RecruitmentCriteriaEditor 
                criteria={recruitmentCriteria} 
                onChange={setRecruitmentCriteria} 
              />
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleUpdateJob} className="bg-teal-600 hover:bg-teal-700">
                Update Job
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
<Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
  <DialogContent className="max-w-sm bg-white">
    <DialogHeader>
      <DialogTitle className="text-gray-900">Delete Job Opening</DialogTitle>
    </DialogHeader>
    <div className="py-4">
      <p className="text-gray-600 text-sm">Are you sure you want to delete this job? All applications for this job will also be removed.</p>
    </div>
    <div className="flex justify-end gap-3">
      <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
        Cancel
      </Button>
      <Button onClick={handleDeleteJob} className="bg-red-600 hover:bg-red-700 text-white">
        Delete Job
      </Button>
    </div>
  </DialogContent>
</Dialog>
    </>
  );
}
