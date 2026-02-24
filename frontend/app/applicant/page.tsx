"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Briefcase, MapPin, Clock, DollarSign, Search, Filter, LogOut, User, LayoutGrid, Upload, CheckCircle, FileText } from "lucide-react";
import storageService from "@/lib/storage";

// PDF text extraction helper
const extractTextFromPDF = async (file: File): Promise<string> => {
  try {
    console.log('🔄 Starting PDF text extraction...');
    const pdfjsLib = await import('pdfjs-dist');
    pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';

    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer, verbosity: 0 });
    const pdf = await loadingTask.promise;
    console.log('📖 PDF loaded:', pdf.numPages, 'pages');
    
    let fullText = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map((item: any) => item.str).join(' ');
      fullText += pageText + '\n';
    }
    
    console.log('✅ Extracted', fullText.trim().length, 'characters');
    return fullText.trim();
  } catch (error) {
    console.error('❌ PDF extraction failed:', error);
    return '';
  }
};

export default function ApplicantPage() {
  const router = useRouter();
  const [jobs, setJobs] = useState<any[]>([]);
  const [isApplyDialogOpen, setIsApplyDialogOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState<any>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showStorageWarning, setShowStorageWarning] = useState(false);
  const [storageInfo, setStorageInfo] = useState({ apps: 0, sizeKB: 0 });
  const [expandedDescriptions, setExpandedDescriptions] = useState<Set<number>>(new Set());
  const [applicationForm, setApplicationForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    resume: "",
    resumeFile: null as File | null,
    coverLetter: "",
    experience: "",
    currentLocation: "",
  });

  useEffect(() => {
    const userType = localStorage.getItem("userType");
    if (userType !== "applicant") {
      router.push("/login");
    }

    // ✅ STORAGE CLEANUP FULLY DISABLED
    // Using Docker + PostgreSQL for unlimited storage
    // Data is automatically synced to database via hybrid storage service
    try {
      const existingApps = localStorage.getItem("applications");
      if (existingApps) {
        const apps = JSON.parse(existingApps);
        const totalSize = new Blob([existingApps]).size;
        
        console.log('📊 Storage Status (Read-Only):');
        console.log('- Total applications:', apps.length);
        console.log('- Storage size:', Math.round(totalSize / 1024), 'KB');
        console.log('- PostgreSQL: Active (unlimited storage)');
        console.log('- Automatic cleanup: DISABLED');
        
        // Update storage info display only
        setStorageInfo({ apps: apps.length, sizeKB: Math.round(totalSize / 1024) });
        
        // ⚠️ NO AUTOMATIC CLEANUP - Data is precious!
        // ALL CLEANUP CODE REMOVED TO PREVENT DATA LOSS
        // localStorage is just a cache - PostgreSQL has the real data
      }
    } catch (error) {
      console.error('⚠️ Error reading storage info:', error);
      // DO NOT delete data on errors - just log it
      console.log('📝 Storage info unavailable, but data is safe in PostgreSQL');
    }

    // Load jobs from localStorage - only show active jobs to applicants
    const savedJobs = localStorage.getItem("jobOpenings");
    if (savedJobs) {
      const allJobs = JSON.parse(savedJobs);
      // Filter out paused jobs (isActive === false)
      const activeJobs = allJobs.filter((job: any) => job.isActive !== false);
      setJobs(activeJobs);
    }
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem("userType");
    router.push("/login");
  };

  const handleCleanupStorage = () => {
    // ⚠️ CLEANUP DISABLED - Using PostgreSQL for storage
    alert('ℹ️ Storage cleanup is no longer needed!\n\nThis application now uses PostgreSQL with unlimited storage.\n\nYour localStorage is just a cache - all data is safely stored in the database.\n\nIf you want to clear the cache, you can refresh the page.');
    setShowStorageWarning(false);
  };

  const handleApplyClick = (job: any) => {
    setSelectedJob(job);
    
    // Pre-fill form with profile data if available
    const userProfile = localStorage.getItem("userProfile");
    if (userProfile) {
      const profile = JSON.parse(userProfile);
      console.log('📋 Pre-filling application with profile data');
      console.log('- Profile resume:', profile.resume);
      console.log('- Profile resumeData exists:', !!profile.resumeData);
      console.log('- Profile resume text length:', profile.resumeData?.extractedText?.length || 0);
      
      setApplicationForm({
        fullName: profile.fullName || "",
        email: profile.email || "",
        phone: profile.phone || "",
        resume: profile.resume || "",
        resumeFile: null,
        coverLetter: "",
        experience: profile.yearsOfExperience || "",
        currentLocation: profile.location || "",
      });
    }
    setIsApplyDialogOpen(true);
  };

  const handleSubmitApplication = async () => {
    if (!applicationForm.fullName || !applicationForm.email || !applicationForm.phone) {
      alert("Please fill in all required fields (Name, Email, Phone)");
      return;
    }

    let resumeData = null;

    // Convert resume file to base64 for localStorage storage
    if (applicationForm.resumeFile) {
      try {
        const base64Resume = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(applicationForm.resumeFile as File);
        });

        // Extract text from PDF
        let extractedText = '';
        if (applicationForm.resumeFile.type === 'application/pdf') {
          extractedText = await extractTextFromPDF(applicationForm.resumeFile);
        }

        resumeData = {
          name: applicationForm.resumeFile.name,
          type: applicationForm.resumeFile.type,
          size: applicationForm.resumeFile.size,
          data: base64Resume,
          extractedText: extractedText,
          uploadedDate: new Date().toISOString(),
        };
        
        console.log('📦 Resume uploaded:', applicationForm.resumeFile.name);
        console.log('📝 Text extracted:', extractedText.length, 'characters');
      } catch (error) {
        console.error('❌ Error uploading resume:', error);
        alert("Error uploading resume. Please try again.");
        return;
      }
    } else {
      // Use resume from profile if available
      const userProfile = localStorage.getItem("userProfile");
      if (userProfile) {
        const profile = JSON.parse(userProfile);
        if (profile.resumeData) {
          resumeData = profile.resumeData;
          console.log('📋 Using resume from profile:');
          console.log('- Resume name:', resumeData.name);
          console.log('- Resume uploaded date:', resumeData.uploadedDate);
          console.log('- Extracted text length:', resumeData.extractedText?.length || 0);
          console.log('- First 200 chars:', resumeData.extractedText?.substring(0, 200) || 'NO TEXT');
        } else {
          console.warn('⚠️ Profile exists but no resumeData found');
        }
      } else {
        console.warn('⚠️ No user profile found in localStorage');
      }
    }

    // Get profile picture from user profile
    let profilePicture = "";
    const userProfile = localStorage.getItem("userProfile");
    if (userProfile) {
      const profile = JSON.parse(userProfile);
      profilePicture = profile.profilePicture || "";
    }

    // Create application object
    const application = {
      id: Date.now(),
      jobId: selectedJob.id,
      jobTitle: selectedJob.postingTitle,
      department: selectedJob.departmentName,
      location: selectedJob.location,
      jobType: selectedJob.jobType,
      salary: selectedJob.salary,
      appliedDate: new Date().toISOString().split("T")[0],
      status: "Under Review",
      applicantName: applicationForm.fullName,
      email: applicationForm.email,
      phone: applicationForm.phone,
      currentLocation: applicationForm.currentLocation,
      experience: applicationForm.experience,
      resume: applicationForm.resume,
      resumeData: resumeData,
      coverLetter: applicationForm.coverLetter,
      skills: selectedJob.requiredSkills || "",
      profilePicture: profilePicture,
    };

    console.log('✅ APPLICATION CREATED:');
    console.log('- Application ID:', application.id);
    console.log('- Resume data exists:', !!application.resumeData);
    console.log('- Resume text length:', application.resumeData?.extractedText?.length || 0);

    // Remove base64 data to save localStorage space (keep only extracted text and metadata)
    const applicationToSave = {
      ...application,
      resumeData: application.resumeData ? {
        name: application.resumeData.name,
        type: application.resumeData.type,
        size: application.resumeData.size,
        extractedText: application.resumeData.extractedText,
        uploadedDate: application.resumeData.uploadedDate,
        // data field removed to save space
      } : null
    };

    // Save to PostgreSQL (unlimited storage) via storage service
    try {
      console.log('💾 Saving application to PostgreSQL...');
      
      const existingApplications = await storageService.loadApplications();
      const updatedApplications = [...existingApplications, applicationToSave];
      
      await storageService.saveApplications(updatedApplications);
      
      console.log('✅ Application saved successfully to PostgreSQL');
    } catch (error) {
      console.error('❌ Error saving application:', error);
      alert('❌ Failed to save application. Please try again or contact support.');
      return;
    }

    // Update job applicant count
    const updatedJobs = jobs.map(job => {
      if (job.id === selectedJob.id) {
        return { ...job, applicants: (job.applicants || 0) + 1 };
      }
      return job;
    });
    localStorage.setItem("jobOpenings", JSON.stringify(updatedJobs));
    setJobs(updatedJobs);

    // Save user data for future applications
    localStorage.setItem("userData", JSON.stringify({
      fullName: applicationForm.fullName,
      email: applicationForm.email,
      phone: applicationForm.phone,
      location: applicationForm.currentLocation,
      experience: applicationForm.experience,
    }));

    // Show success and close
    setIsApplyDialogOpen(false);
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);

    // Reset form
    setApplicationForm({
      fullName: "",
      email: "",
      phone: "",
      resume: "",
      resumeFile: null,
      coverLetter: "",
      experience: "",
      currentLocation: "",
    });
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
            <Link href="/applicant" className="text-sm font-medium text-gray-900 transition-colors">
              Browse Jobs
            </Link>
            <Link href="/applicant/applications" className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">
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
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Find Your Dream Job</h1>
          <p className="text-gray-600">Discover opportunities that match your skills and interests</p>
        </div>

        {/* Storage Info Banner - Now showing PostgreSQL status */}
        {storageInfo.apps > 0 && (
          <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4 flex items-center justify-between animate-fade-in">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-green-100 rounded-full flex items-center justify-center shrink-0">
                <svg className="h-5 w-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-medium text-green-900">PostgreSQL Storage Active</p>
                <p className="text-xs text-green-700">
                  {storageInfo.apps} applications synced. Unlimited storage available via Docker.
                </p>
              </div>
            </div>
            <button
              onClick={() => setStorageInfo({ apps: 0, sizeKB: 0 })}
              className="text-green-600 hover:text-green-800 px-2"
            >
              ✕
            </button>
          </div>
        )}

        {/* Search Bar */}
        <Card className="mb-8 shadow-sm animate-slide-in animate-delay-100">
          <CardContent className="p-6">
            <div className="flex gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search jobs..."
                  className="w-full pl-10 pr-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <Button size="lg" className="px-8">
                <Filter className="h-5 w-5 mr-2" />
                Filters
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Job Listings */}
        <div className="space-y-4">
          {jobs.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <Briefcase className="h-16 w-16 mx-auto text-gray-300 mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">No Job Openings Available</h3>
                <p className="text-gray-600">Check back later for new opportunities!</p>
              </CardContent>
            </Card>
          ) : (
            jobs.map((job, index) => (
              <Card key={job.id} className="hover:shadow-md transition-all duration-300 cursor-pointer animate-fade-in-up" style={{animationDelay: `${index * 0.1}s`}}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-start gap-4">
                        <div className="h-12 w-12 bg-teal-100 rounded-lg flex items-center justify-center flex-shrink-0">
                          <Briefcase className="h-6 w-6 text-teal-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="text-xl font-semibold text-gray-900 mb-1 hover:text-teal-600">
                            {job.postingTitle}
                          </h3>
                          <p className="text-gray-600 font-medium mb-3">{job.departmentName}</p>
                          
                          <div className="flex flex-wrap gap-4 mb-3">
                            <div className="flex items-center text-sm text-gray-600">
                              <MapPin className="h-4 w-4 mr-1" />
                              {job.location}
                            </div>
                            <div className="flex items-center text-sm text-gray-600">
                              <Clock className="h-4 w-4 mr-1" />
                              {job.jobType}
                            </div>
                            {job.salary !== "None" && (
                              <div className="flex items-center text-sm text-gray-600">
                                <DollarSign className="h-4 w-4 mr-1" />
                                {job.salary}
                              </div>
                            )}
                          </div>

                          {job.jobDescription && (
                            <div className="mb-4">
                              <p className={`text-gray-600 whitespace-pre-wrap ${
                                expandedDescriptions.has(job.id) ? '' : 'line-clamp-3'
                              }`}>
                                {job.jobDescription}
                              </p>
                              {job.jobDescription.length > 150 && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setExpandedDescriptions(prev => {
                                      const newSet = new Set(prev);
                                      if (newSet.has(job.id)) {
                                        newSet.delete(job.id);
                                      } else {
                                        newSet.add(job.id);
                                      }
                                      return newSet;
                                    });
                                  }}
                                  className="text-teal-600 hover:text-teal-700 text-sm font-medium mt-1 focus:outline-none"
                                >
                                  {expandedDescriptions.has(job.id) ? 'Show less' : 'Read more'}
                                </button>
                              )}
                            </div>
                          )}

                          <div className="flex items-center justify-between">
                            <div className="flex gap-2">
                              <Badge variant="outline" className="text-xs">
                                {job.numPositions} {job.numPositions === "1" ? "Position" : "Positions"}
                              </Badge>
                              {job.requiredSkills && (
                                <Badge variant="outline" className="text-xs bg-teal-50 text-teal-700 border-teal-200">
                                  Skills: {job.requiredSkills.split(',')[0]}...
                                </Badge>
                              )}
                            </div>
                            <Button 
                              className="bg-teal-600 hover:bg-teal-700" 
                              onClick={() => handleApplyClick(job)}
                            >
                              Apply Now
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Success Message */}
        {showSuccess && (
          <div className="fixed bottom-4 right-4 bg-gradient-to-r from-teal-600 to-teal-700 text-white px-6 py-4 rounded-lg shadow-glow flex items-center gap-3 animate-bounce-in z-50">
            <CheckCircle className="h-5 w-5 animate-scale-in" />
            <div>
              <p className="font-semibold">Application Submitted!</p>
              <p className="text-sm text-teal-100">Your application has been sent successfully</p>
            </div>
          </div>
        )}
      </main>

      {/* Apply Dialog */}
      <Dialog open={isApplyDialogOpen} onOpenChange={setIsApplyDialogOpen}>
        <DialogContent className="max-w-2xl bg-white text-gray-900 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl text-gray-900">Apply for {selectedJob?.postingTitle}</DialogTitle>
            <p className="text-sm text-gray-600 mt-1">{selectedJob?.departmentName} • {selectedJob?.location}</p>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-gray-900">Full Name *</Label>
                <Input
                  value={applicationForm.fullName}
                  onChange={(e) => setApplicationForm({ ...applicationForm, fullName: e.target.value })}
                  className="bg-white text-gray-900"
                  placeholder="Enter your full name"
                />
              </div>
              <div>
                <Label className="text-gray-900">Email *</Label>
                <Input
                  type="email"
                  value={applicationForm.email}
                  onChange={(e) => setApplicationForm({ ...applicationForm, email: e.target.value })}
                  className="bg-white text-gray-900"
                  placeholder="your.email@example.com"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-gray-900">Phone Number *</Label>
                <Input
                  type="tel"
                  value={applicationForm.phone}
                  onChange={(e) => setApplicationForm({ ...applicationForm, phone: e.target.value })}
                  className="bg-white text-gray-900"
                  placeholder="+1 (555) 000-0000"
                />
              </div>
              <div>
                <Label className="text-gray-900">Current Location</Label>
                <Input
                  value={applicationForm.currentLocation}
                  onChange={(e) => setApplicationForm({ ...applicationForm, currentLocation: e.target.value })}
                  className="bg-white text-gray-900"
                  placeholder="City, State"
                />
              </div>
            </div>

            <div>
              <Label className="text-gray-900">Years of Experience</Label>
              <select
                value={applicationForm.experience}
                onChange={(e) => setApplicationForm({ ...applicationForm, experience: e.target.value })}
                className="flex h-10 w-full rounded-md border border-input bg-white text-gray-900 px-3 py-2 text-sm"
              >
                <option value="">Select experience</option>
                <option value="0-1 years">0-1 years</option>
                <option value="1-3 years">1-3 years</option>
                <option value="3-5 years">3-5 years</option>
                <option value="5-10 years">5-10 years</option>
                <option value="10+ years">10+ years</option>
              </select>
            </div>

            <div>
              <Label className="text-gray-900">Resume/CV</Label>
              {!applicationForm.resumeFile && applicationForm.resume && (
                <div className="mb-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-center gap-2 text-blue-700">
                    <FileText className="h-4 w-4" />
                    <span className="text-sm font-medium">Using your profile resume: {applicationForm.resume}</span>
                  </div>
                  <p className="text-xs text-blue-600 mt-1">Upload a different resume below to replace it, or leave as-is to use your profile resume</p>
                </div>
              )}
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-teal-500 transition-colors cursor-pointer">
                <Upload className="h-8 w-8 mx-auto text-gray-400 mb-2" />
                <p className="text-sm text-gray-600 mb-1">Click to upload or drag and drop</p>
                <p className="text-xs text-gray-500">PDF, DOC, DOCX (Max 5MB)</p>
                <Input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      if (file.size > 5 * 1024 * 1024) {
                        alert("File size must be less than 5MB");
                        return;
                      }
                      setApplicationForm({ 
                        ...applicationForm, 
                        resume: file.name,
                        resumeFile: file
                      });
                    }
                  }}
                  className="hidden"
                  id="resume-upload"
                />
                <label htmlFor="resume-upload" className="cursor-pointer">
                  <Button type="button" variant="outline" className="mt-3" onClick={() => document.getElementById("resume-upload")?.click()}>
                    Choose File
                  </Button>
                </label>
                {applicationForm.resumeFile && (
                  <div className="mt-3 p-2 bg-teal-50 rounded flex items-center justify-between">
                    <p className="text-sm text-teal-600 font-medium">✓ {applicationForm.resume}</p>
                    <button
                      onClick={() => setApplicationForm({ ...applicationForm, resume: "", resumeFile: null })}
                      className="text-red-500 hover:text-red-700 text-sm"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div>
              <Label className="text-gray-900">Cover Letter (Optional)</Label>
              <textarea
                value={applicationForm.coverLetter}
                onChange={(e) => setApplicationForm({ ...applicationForm, coverLetter: e.target.value })}
                className="flex min-h-[120px] w-full rounded-md border border-input bg-white text-gray-900 px-3 py-2 text-sm placeholder:text-gray-500"
                placeholder="Tell us why you're a great fit for this position..."
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button variant="outline" onClick={() => setIsApplyDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSubmitApplication} className="bg-teal-600 hover:bg-teal-700">
                Submit Application
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
