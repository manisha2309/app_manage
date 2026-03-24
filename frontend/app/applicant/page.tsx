"use client";
import api from "@/lib/api";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Briefcase, MapPin, Clock, DollarSign, Search, Filter, LogOut, User, LayoutGrid, Upload, CheckCircle, FileText, Loader2 } from "lucide-react";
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
  const [isScreeningResume, setIsScreeningResume] = useState(false);
  const [showScreeningResult, setShowScreeningResult] = useState(false);
  const [screeningResult, setScreeningResult] = useState<{
    quality: 'green' | 'yellow' | 'red';
    message: string;
    canProceed: boolean;
  } | null>(null);
  const [pendingApplicationData, setPendingApplicationData] = useState<any>(null);
  const [jobQuestions, setJobQuestions] = useState<any[]>([]);
const [questionAnswers, setQuestionAnswers] = useState<Record<string, string>>({});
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
  (async () => {
    const userType = localStorage.getItem("userType");
    if (userType !== "applicant") {
      router.push("/login");
    }

    try {
      const existingApps = localStorage.getItem("applications");
      if (existingApps) {
        const apps = JSON.parse(existingApps);
        const totalSize = new Blob([existingApps]).size;
        setStorageInfo({ apps: apps.length, sizeKB: Math.round(totalSize / 1024) });
      }
    } catch (error) {
      console.error('Error reading storage info:', error);
    }

    // Load jobs from API
    try {
      const apiJobs = await api.jobs.getAll(false);
      const formatted = apiJobs.map((job: any) => ({
        id: job.id,
        postingTitle: job.title,
        departmentName: job.department,
        location: job.location,
        jobType: job.type === 'FULL_TIME' ? 'Full time' : job.type,
        numPositions: job.numberOfPositions || 1,
        jobDescription: job.fullDescription,
        requiredSkills: job.requirements?.skills?.join(', ') || '',
        salary: job.ctcRange || 'None',
        isActive: job.isActive,
        scoringCriteria: job.scoringCriteria,
      }));
      setJobs(formatted);
    } catch (err) {
      console.error('Failed to load jobs from API:', err);
      const savedJobs = localStorage.getItem("jobOpenings");
      if (savedJobs) {
        const allJobs = JSON.parse(savedJobs);
        const activeJobs = allJobs.filter((job: any) => job.isActive !== false);
        setJobs(activeJobs);
      }
    }
  })();
}, [router]);


  const handleLogout = () => {
    localStorage.removeItem("userType");
    router.push("/login");
  };

  // AI Resume Screening Function
  const screenResumeQuality = async (resumeText: string, jobDescription: string): Promise<{
    quality: 'green' | 'yellow' | 'red';
    message: string;
    canProceed: boolean;
  }> => {
    try {
      const ollamaEndpoint = process.env.NEXT_PUBLIC_OLLAMA_ENDPOINT || 'http://10.10.10.7:12434';
      const ollamaModel = process.env.NEXT_PUBLIC_OLLAMA_MODEL || 'deepseek-r1:32b';

      const prompt = `You are a fair resume evaluator for tech hiring. Evaluate this resume holistically based on OVERALL QUALITY and EFFORT, not AI-detection paranoia.

Job Description:
${jobDescription}

Resume Content:
${resumeText.substring(0, 3000)}

**CRITICAL EVALUATION PHILOSOPHY:**
- Focus on what the candidate HAS, not what they lack
- Common projects (Sorting Visualizer, Todo App, Portfolio) show LEARNING - that's GOOD for fresh grads
- Internships, TA roles, campus positions = REAL EXPERIENCE (not fake)
- AI-assisted writing is NORMAL in 2026 - judge on CONTENT, not writing style
- Fresh graduates will have learning projects - this is EXPECTED and ACCEPTABLE

**Classify into ONE category:**

🔴 **RED (Reject) - Use RARELY, needs MULTIPLE major problems:**
   ✗ Zero relevant experience AND zero technical projects
   ✗ No education or completely irrelevant field (e.g., history major → software engineer with zero coding)
   ✗ Empty resume with just buzzwords and no actual content
   ✗ Obvious fake credentials (claims impossible achievements)
   ✗ Literally just AI-generated filler with no real information
   **Example RED:** "I am passionate developer with skills in everything" - no projects, no education, no experience

🟡 **YELLOW (Review) - DEFAULT for most entry-level candidates:**
   ✓ Has relevant education (engineering, CS, IT, bootcamp)
   ✓ Has learning projects (even simple ones like calculators, todo apps, clones)
   ✓ Projects have code/GitHub (shows they actually built something)
   ✓ Any tech internship, TA role, freelance work
   ✓ Relevant skills listed (HTML/CSS/JS, React, Python, Java, etc.)
   ✓ Professional format with contact info
   ✓ Missing some job requirements but shows potential
   **Example YELLOW:** Fresh grad with GeeksforGeeks TA role, 2 projects, relevant skills - PERFECT YELLOW

🟢 **GREEN (Approved) - Clear strong candidates:**
   ✓ 1+ years professional experience OR multiple internships
   ✓ Deployed/production projects with real users
   ✓ Strong alignment with job requirements (has 70%+ required skills)
   ✓ Specific achievements with metrics (improved performance by X%, built feature used by Y users)
   ✓ Advanced projects beyond tutorials (ML models, full-stack apps, open-source contributions)
   **Example GREEN:** 2 years experience + 3 production apps + strong skill match

**DECISION RULES:**
1. Has relevant degree + any projects + any internship/work = Minimum YELLOW
2. Has education + 2+ projects with GitHub = YELLOW (even if projects are simple)
3. Real company name (GeeksforGeeks, TCS, Infosys, startups) + projects = YELLOW or GREEN
4. Only mark RED if resume is genuinely empty/fake/completely wrong field
5. When uncertain, default to YELLOW (let human review)
6. Learning projects = Valid for fresh graduates (don't penalize)

Respond in EXACT format:
QUALITY: [RED/YELLOW/GREEN]
REASON: [One positive sentence about what they have OR clear critical flaw for RED]`;

let analysisText = '';

try {
  // Try Ollama first
  const ollamaResponse = await fetch(`${ollamaEndpoint}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(5000),
    body: JSON.stringify({
      model: ollamaModel,
      prompt: prompt,
      stream: false,
      options: { temperature: 0.7 }
    }),
  });

  if (ollamaResponse.ok) {
    const ollamaData = await ollamaResponse.json();
    analysisText = ollamaData.response || '';
  } else {
    throw new Error('Ollama unavailable');
  }
} catch {
  // Fallback to Groq
  const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.NEXT_PUBLIC_GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 300,
    }),
  });

  if (!groqResponse.ok) throw new Error('AI service unavailable');
  const groqData = await groqResponse.json();
  analysisText = groqData.choices?.[0]?.message?.content || '';
}    
// const response = await fetch(`${ollamaEndpoint}/api/generate`, {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({
      //     model: ollamaModel,
      //     prompt: prompt,
      //     stream: true,
      //     options: { temperature: 0.7, top_p: 0.9 }
      //   }),
      // });

      // if (!response.ok) throw new Error('AI service unavailable');

      // const reader = response.body?.getReader();
      // const decoder = new TextDecoder();
      // let analysisText = '';

      // if (reader) {
      //   while (true) {
      //     const { done, value } = await reader.read();
      //     if (done) break;
      //     const chunk = decoder.decode(value);
      //     const lines = chunk.split('\n').filter(line => line.trim());
      //     for (const line of lines) {
      //       try {
      //         const json = JSON.parse(line);
      //         if (json.response) analysisText += json.response;
      //       } catch (e) { }
      //     }
      //   }
      // }

      // Parse result
      const qualityMatch = analysisText.match(/QUALITY:\s*(RED|YELLOW|GREEN)/i);
      const reasonMatch = analysisText.match(/REASON:\s*(.+?)(?:\n|$)/i);

      let quality = (qualityMatch?.[1]?.toLowerCase() || 'yellow') as 'green' | 'yellow' | 'red';
      let reason = reasonMatch?.[1]?.trim() || 'Resume requires human review.';

      // Safety Override: Prevent false REDs for decent resumes
      if (quality === 'red') {
        const resumeLower = resumeText.toLowerCase();
        
        // Check for quality indicators that should prevent RED
        const hasEducation = /(?:bachelor|degree|engineering|b\.?tech|b\.?e\.|college|university|diploma)/i.test(resumeText);
        const hasProjects = /(?:project|github|deployed|application|app|website|built|developed)/i.test(resumeText);
        const hasExperience = /(?:intern|experience|work|job|role|position|assistant|ta|freelance)/i.test(resumeText);
        const hasSkills = /(?:javascript|python|java|react|node|html|css|sql|mongodb|express|angular|vue|typescript|c\+\+)/i.test(resumeText);
        const hasContact = /(?:@|email|phone|linkedin|github\.com)/i.test(resumeText);
        
        // If resume has at least 3 of these quality indicators, override RED to YELLOW
        const qualityScore = [hasEducation, hasProjects, hasExperience, hasSkills, hasContact].filter(Boolean).length;
        
        if (qualityScore >= 3) {
          console.log('⚠️ Safety Override: RED → YELLOW (Quality score:', qualityScore, '/5)');
          quality = 'yellow';
          reason = 'Resume shows potential with education, projects, and experience. Flagged for human review.';
        }
      }

      return {
        quality,
        message: reason,
        canProceed: quality !== 'red'
      };

    } catch (error) {
      console.error('❌ Resume screening failed:', error);
      // Default to yellow (allow but warn) if screening fails
      return {
        quality: 'yellow',
        message: 'AI screening unavailable. Resume will be reviewed by admin.',
        canProceed: true
      };
    }
  };

  const handleCleanupStorage = () => {
    // ⚠️ CLEANUP DISABLED - Using PostgreSQL for storage
    alert('ℹ️ Storage cleanup is no longer needed!\n\nThis application now uses PostgreSQL with unlimited storage.\n\nYour localStorage is just a cache - all data is safely stored in the database.\n\nIf you want to clear the cache, you can refresh the page.');
    setShowStorageWarning(false);
  };

  // const handleApplyClick = async(job: any) => {
  //   setSelectedJob(job);
    
  //   // Pre-fill form with profile data if available
  //   const userProfile = localStorage.getItem("userProfile");
  //   if (userProfile) {
  //     const profile = JSON.parse(userProfile);
  //     console.log('📋 Pre-filling application with profile data');
  //     console.log('- Profile resume:', profile.resume);
  //     console.log('- Profile resumeData exists:', !!profile.resumeData);
  //     console.log('- Profile resume text length:', profile.resumeData?.extractedText?.length || 0);
      
  //     setApplicationForm({
  //       fullName: profile.fullName || "",
  //       email: profile.email || "",
  //       phone: profile.phone || "",
  //       resume: profile.resume || "",
  //       resumeFile: null,
  //       coverLetter: "",
  //       experience: profile.yearsOfExperience || "",
  //       currentLocation: profile.location || "",
  //     });
  //   }
  const handleApplyClick = async (job: any) => {
    setSelectedJob(job);

    const loggedInEmail = localStorage.getItem("registeredEmail") || "";
    const profileKey = loggedInEmail ? `userProfile_${loggedInEmail}` : "userProfile";

    const savedProfile = localStorage.getItem(profileKey);
    const genericProfile = localStorage.getItem("userProfile");
    const regName  = localStorage.getItem("registeredName") || "";
    const regEmail = loggedInEmail;
    const regPhone = localStorage.getItem("registeredPhone") || "";

    let fillData = {
      fullName: "",
      email: "",
      phone: "",
      resume: "",
      resumeData: null as any,
      experience: "",
      currentLocation: "",
    };

    if (savedProfile) {
      const p = JSON.parse(savedProfile);
      fillData = {
        fullName: p.fullName || regName,
        email: p.email || regEmail,
        phone: p.phone || regPhone,
        resume: p.resume || "",
        resumeData: p.resumeData || null,
        experience: p.yearsOfExperience || "",
        currentLocation: p.location || "",
      };
    } else if (genericProfile) {
      const p = JSON.parse(genericProfile);
      fillData = {
        fullName: p.fullName || regName,
        email: p.email || regEmail,
        phone: p.phone || regPhone,
        resume: p.resume || "",
        resumeData: p.resumeData || null,
        experience: p.yearsOfExperience || "",
        currentLocation: p.location || "",
      };
    } else {
      fillData.fullName = regName;
      fillData.email    = regEmail;
      fillData.phone    = regPhone;

      try {
        const token = localStorage.getItem("token");
        if (token && token !== "admin-token-bypass") {
          const meRes = await fetch("http://localhost:3001/api/auth/me", {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (meRes.ok) {
            const me = await meRes.json();
            fillData.fullName = me.fullName || regName;
            fillData.email    = me.email    || regEmail;
            fillData.phone    = me.phone    || regPhone;
            localStorage.setItem("registeredName",  fillData.fullName);
            localStorage.setItem("registeredEmail", fillData.email);
            localStorage.setItem("registeredPhone", fillData.phone || "");
          }
        }
      } catch (err) {
        console.warn("Could not fetch profile from backend, using local data");
      }
    }

    setApplicationForm({
      fullName:        fillData.fullName,
      email:           fillData.email,
      phone:           fillData.phone,
      resume:          fillData.resume,
      resumeFile:      null,
      coverLetter:     "",
      experience:      fillData.experience,
      currentLocation: fillData.currentLocation,
    });

    // Load questions for this job
    // Load questions for this job
try {
  const res = await fetch(`http://localhost:3001/api/jobs/${job.id}/questions`);
  if (res.ok) {
    const questions = await res.json();
    setJobQuestions(questions);
    setQuestionAnswers({});
  }
} catch (err) {
  setJobQuestions([]);
}
    setIsApplyDialogOpen(true);
  };

  const completeApplicationSubmission = async (applicationData: any) => {
    console.log('✅ Completing application submission...');

    // Save to PostgreSQL (unlimited storage) via storage service
    try {
      console.log('💾 Saving application to PostgreSQL...');
      
      const existingApplications = await storageService.loadApplications();
      const updatedApplications = [...existingApplications, applicationData];
      
      await storageService.saveApplications(updatedApplications);
      
      console.log('✅ Application saved successfully to PostgreSQL');
      // Save question answers if any
if (jobQuestions.length > 0 && Object.keys(questionAnswers).length > 0) {
  try {
    const answers = jobQuestions
      .filter(q => questionAnswers[q.id])
      .map(q => ({
        questionId: q.id,
        answerText: questionAnswers[q.id],
      }));

    if (answers.length > 0) {
      // Get the application ID from the saved application
      // const allApps = await storageService.loadApplications();
      // const savedApp = allApps[allApps.length - 1];
      
      // if (savedApp?.id) {
      //   await fetch(`http://localhost:3001/api/applications/${savedApp.id}/answers`, {
      //     method: 'POST',
      //     headers: { 'Content-Type': 'application/json' },
      //     body: JSON.stringify({ answers }),
      //   });
      //   console.log('✅ Answers saved successfully');
      // }
      const allApps = await storageService.loadApplications();
      const savedApp = allApps.find((a: any) =>
        (a.email === applicationData.email || 
         a.applicantName === applicationData.applicantName) &&
        a.jobId === applicationData.jobId
      );

      console.log('📋 Found app for answers:', savedApp?.id);

      if (savedApp?.id) {
        const answerResponse = await fetch(`http://localhost:3001/api/applications/${savedApp.id}/answers`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ answers }),
        });
        if (answerResponse.ok) {
          console.log('✅ Answers saved and scored successfully');
        } else {
          console.error('❌ Failed to save answers:', answerResponse.status);
        }
      }
    }
  } catch (err) {
    console.error('Failed to save answers:', err);
  }
}
    } catch (error) {
      console.error('❌ Error saving application:', error);
      alert('❌ Failed to save application. Please try again or contact support.');
      return;
    }

    // Update job applicant count
    const updatedJobs = jobs.map(job => {
      if (job.id === selectedJob?.id) {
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
    
    // Clear screening state
    setScreeningResult(null);
    setShowScreeningResult(false);
    setPendingApplicationData(null);
  };

  const handleSubmitApplication = async () => {
    if (!applicationForm.fullName || !applicationForm.email || !applicationForm.phone) {
      alert("Please fill in all required fields (Name, Email, Phone)");
      return;
    }

    // Get profile picture from userProfile if available
    let profilePicture = null;
    const userProfile = localStorage.getItem("userProfile");
    if (userProfile) {
      const profile = JSON.parse(userProfile);
      profilePicture = profile.profilePicture || null;
    }

    let resumeData = null;
    let resumeText = '';


    if (applicationForm.resumeFile) {
  try {
    // Upload resume file to backend
    const formData = new FormData();
    formData.append('resume', applicationForm.resumeFile);

    const uploadResponse = await fetch('http://localhost:3001/api/upload/resume', {
      method: 'POST',
      body: formData,
    });

    if (!uploadResponse.ok) throw new Error('Upload failed');

    const uploadResult = await uploadResponse.json();

    // Extract text from PDF
    let extractedText = '';
    if (applicationForm.resumeFile.type === 'application/pdf') {
      extractedText = await extractTextFromPDF(applicationForm.resumeFile);
    }

    resumeData = {
      name: applicationForm.resumeFile.name,
      type: applicationForm.resumeFile.type,
      size: applicationForm.resumeFile.size,
      url: uploadResult.url,
      extractedText: extractedText,
      uploadedDate: new Date().toISOString(),
    };

    resumeText = extractedText;
    console.log('📦 Resume uploaded to backend:', uploadResult.url);
  } catch (error) {
    console.error('❌ Error uploading resume:', error);
    alert("Error uploading resume. Please try again.");
    return;
  }
}
     else {
      // Use resume from profile if available
      const userProfile = localStorage.getItem("userProfile");
      if (userProfile) {
        const profile = JSON.parse(userProfile);
        if (profile.resumeData) {
          resumeData = profile.resumeData;
            resumeText = resumeData.extractedText || '';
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

    // AI Resume Screening
    let screening = null;
    if (resumeText.length > 100) {
      setIsScreeningResume(true);
      const jobDescription = `${selectedJob.postingTitle}\n${selectedJob.jobDescription}\n${selectedJob.requiredSkills}`;
      screening = await screenResumeQuality(resumeText, jobDescription);
      setScreeningResult(screening);
      setIsScreeningResume(false);
    } else {
      // No resume text, default to yellow
      screening = {
        quality: 'yellow' as const,
        message: 'No resume text found. Application will require manual review.',
        canProceed: true
      };
      setScreeningResult(screening);
    }

    // Create application object with AI screening result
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
      // resume: applicationForm.resume,
      resume: resumeData?.url || applicationForm.resume,
      resumeData: resumeData,
      coverLetter: applicationForm.coverLetter,
      skills: selectedJob.requiredSkills || "",
      profilePicture: profilePicture,
      aiResumeQuality: screening?.quality || 'yellow',
      aiResumeWarning: screening?.message || null,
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

    // Handle screening results
    if (!screening) {
      // No screening done (shouldn't happen but handle gracefully)
      await completeApplicationSubmission(applicationToSave);
      return;
    }

    if (screening.quality === 'red') {
      // RED flag - block submission, show dialog
      console.log('🚫 Application blocked: Red flag detected');
      setShowScreeningResult(true);
      return;
    } else if (screening.quality === 'yellow') {
      // YELLOW flag - show warning, wait for user confirmation
      console.log('⚠️ Yellow flag detected, awaiting user confirmation');
      setPendingApplicationData(applicationToSave);
      setShowScreeningResult(true);
      return;
    } else {
      // GREEN flag - submit and show success with dot explanation
      console.log('✅ Green flag - submitting application');
      await completeApplicationSubmission(applicationToSave);
      setShowScreeningResult(true);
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
                {/* Job Questions */}
{jobQuestions.length > 0 && (
  <div className="space-y-4 pt-2">
    <div className="border-t pt-4">
      <h3 className="font-semibold text-gray-900 mb-3">Application Questions</h3>
      {jobQuestions.map((q: any) => (
        <div key={q.id} className="space-y-1 mb-4">
          <Label className="text-gray-900">
            {q.question}
            {q.isRequired && <span className="text-red-500 ml-1">*</span>}
          </Label>
          {q.questionType === 'YES_NO' ? (
            <select
              value={questionAnswers[q.id] || ''}
              onChange={(e) => setQuestionAnswers({ ...questionAnswers, [q.id]: e.target.value })}
              className="w-full h-10 px-3 border rounded-md bg-white text-gray-900 text-sm"
            >
              <option value="">Select an answer</option>
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          ) : (
            <textarea
              value={questionAnswers[q.id] || ''}
              onChange={(e) => setQuestionAnswers({ ...questionAnswers, [q.id]: e.target.value })}
              className="w-full min-h-[80px] px-3 py-2 border rounded-md bg-white text-gray-900 text-sm"
              placeholder="Type your answer here..."
            />
          )}
        </div>
      ))}
    </div>
  </div>
)}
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

      {/* AI Resume Screening Progress Dialog */}
      <Dialog open={isScreeningResume}>
        <DialogContent className="max-w-sm bg-white">
          <div className="flex flex-col items-center gap-4 py-6">
            <Loader2 className="h-10 w-10 animate-spin text-purple-600" />
            <p className="text-sm font-medium text-gray-900">Analyzing your resume with AI...</p>
            <p className="text-xs text-gray-500 text-center">This may take a few seconds</p>
          </div>
        </DialogContent>
      </Dialog>

      {/* AI Resume Screening Result Dialog */}
      <Dialog open={showScreeningResult} onOpenChange={(open) => {
        if (!open && screeningResult?.quality !== 'yellow') {
          setShowScreeningResult(false);
        }
      }}>
        <DialogContent className="max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {screeningResult?.quality === 'red' && (
                <span className="text-red-600 flex items-center gap-2">
                  <span className="text-2xl">❌</span> Application Rejected
                </span>
              )}
              {screeningResult?.quality === 'yellow' && (
                <span className="text-yellow-600 flex items-center gap-2">
                  <span className="text-2xl">⚠️</span> Resume Warning
                </span>
              )}
              {screeningResult?.quality === 'green' && (
                <span className="text-green-600 flex items-center gap-2">
                  <span className="text-2xl">✅</span> Application Submitted Successfully!
                </span>
              )}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* AI Quality Indicator Explanation */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <p className="text-xs font-semibold text-gray-700 mb-2">Your AI Resume Quality:</p>
              <div className="flex items-center gap-3">
                <div className={`h-4 w-4 rounded-full shrink-0 ${
                  screeningResult?.quality === 'green' ? 'bg-green-500' :
                  screeningResult?.quality === 'yellow' ? 'bg-yellow-500' :
                  'bg-red-500'
                }`} />
                <div>
                  <p className={`text-sm font-medium ${
                    screeningResult?.quality === 'green' ? 'text-green-700' :
                    screeningResult?.quality === 'yellow' ? 'text-yellow-700' :
                    'text-red-700'
                  }`}>
                    {screeningResult?.quality === 'green' ? '🟢 Green Dot - Approved' :
                     screeningResult?.quality === 'yellow' ? '🟡 Yellow Dot - Warning' :
                     '🔴 Red Dot - Rejected'}
                  </p>
                  <p className="text-xs text-gray-600 mt-1">
                    {screeningResult?.quality === 'green' 
                      ? 'Your resume passed AI screening. Admin will see a green indicator with your application.'
                      : screeningResult?.quality === 'yellow'
                      ? 'Your resume has some concerns. Admin will see a yellow indicator and review manually.'
                      : 'Your resume did not meet quality standards. Please improve and reapply.'}
                  </p>
                </div>
              </div>
            </div>

            {/* AI Analysis Message */}
            <div className="flex items-start gap-3">
              <p className="text-sm text-gray-700">{screeningResult?.message}</p>
            </div>
            
            {screeningResult?.quality === 'red' && (
              <div className="space-y-3 pt-2">
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <p className="text-xs font-semibold text-red-700 mb-2">Please revise your resume with:</p>
                  <ul className="text-xs text-red-600 space-y-1">
                    <li>• Specific, verifiable project details</li>
                    <li>• Concrete experience examples</li>
                    <li>• Relevant skills for this position</li>
                    <li>• Real, detailed project descriptions</li>
                  </ul>
                </div>
                <Button 
                  onClick={() => {
                    setShowScreeningResult(false);
                    setIsApplyDialogOpen(false);
                  }} 
                  className="w-full bg-red-600 hover:bg-red-700"
                >
                  Close & Revise Resume
                </Button>
              </div>
            )}
            
            {screeningResult?.quality === 'yellow' && (
              <div className="space-y-3 pt-2">
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                  <p className="text-xs text-yellow-700">
                    Your application will be marked with a <strong>yellow dot (⚠️)</strong> for admin review. You can still proceed, but improving your resume is recommended.
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      setShowScreeningResult(false);
                      setPendingApplicationData(null);
                    }} 
                    className="flex-1"
                  >
                    Cancel & Revise
                  </Button>
                  <Button 
                    onClick={async () => {
                      setShowScreeningResult(false);
                      if (pendingApplicationData) {
                        await completeApplicationSubmission(pendingApplicationData);
                      }
                    }} 
                    className="flex-1 bg-yellow-600 hover:bg-yellow-700"
                  >
                    Submit Anyway
                  </Button>
                </div>
              </div>
            )}
            
            {screeningResult?.quality === 'green' && (
              <div className="space-y-3 pt-2">
                <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                  <p className="text-xs text-green-700">
                    ✓ Your application has been submitted with a <strong>green dot (✅)</strong>. The admin will see that your resume passed AI quality screening.
                  </p>
                </div>
                <Button 
                  onClick={() => {
                    setShowScreeningResult(false);
                    setIsApplyDialogOpen(false);
                  }} 
                  className="w-full bg-green-600 hover:bg-green-700"
                >
                  Got It!
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}