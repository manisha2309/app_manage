"use client";
import api from "@/lib/api";
import { useState, useEffect } from "react";
import type { ReactElement } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Navbar } from "@/components/layout/Navbar";
import { Search, Filter, Mail, Phone, MapPin, Download, Eye, Star, Briefcase, Calendar, User, FileText, Award, Trash2, Sparkles, Loader2, Database } from "lucide-react";
import { analyzeResumeProjects, buildRAGContext, getInterviewQuestions, initializeVectorStore } from "@/lib/rag-system";
import { verifyResumeGitHubRepos, buildGitHubContext, calculateGitHubRiskScore } from "@/lib/github-verifier";
import storageService from "@/lib/storage";

// Markdown formatter for AI analysis output
const formatMarkdown = (text: string): ReactElement => {
  const lines = text.split('\n');
  const formatted: ReactElement[] = [];
  let listItems: string[] = [];
  let listType: 'ul' | 'ol' | null = null;
  
  const flushList = () => {
    if (listItems.length > 0 && listType) {
      const ListTag = listType;
      formatted.push(
        <ListTag key={`list-${formatted.length}`} className="ml-6 my-3 space-y-1">
          {listItems.map((item, i) => (
            <li key={i} className="text-gray-700">{parseInline(item)}</li>
          ))}
        </ListTag>
      );
      listItems = [];
      listType = null;
    }
  };
  
  const parseInline = (line: string): ReactElement | string => {
    // Process inline markdown - bold, italic, code
    const parts: (string | ReactElement)[] = [];
    let remaining = line;
    let key = 0;
    let iterations = 0;
    const maxIterations = 1000; // Prevent infinite loops
    
    while (remaining.length > 0 && iterations < maxIterations) {
      iterations++;
      
      // Bold text **text** (check bold before italic)
      const boldMatch = remaining.match(/^\*\*([^*]+?)\*\*/);
      if (boldMatch) {
        parts.push(<strong key={key++} className="font-bold text-gray-900">{boldMatch[1]}</strong>);
        remaining = remaining.slice(boldMatch[0].length);
        continue;
      }
      
      // Italic text *text* (single asterisk, not followed by another)
      const italicMatch = remaining.match(/^\*([^*]+?)\*(?!\*)/);
      if (italicMatch) {
        parts.push(<em key={key++} className="italic">{italicMatch[1]}</em>);
        remaining = remaining.slice(italicMatch[0].length);
        continue;
      }
      
      // Code `code`
      const codeMatch = remaining.match(/^`([^`]+?)`/);
      if (codeMatch) {
        parts.push(<code key={key++} className="bg-gray-100 px-1.5 py-0.5 rounded text-sm font-mono">{codeMatch[1]}</code>);
        remaining = remaining.slice(codeMatch[0].length);
        continue;
      }
      
      // Regular text - take until next special character
      const nextSpecial = remaining.search(/[\*`]/);
      if (nextSpecial === -1) {
        parts.push(remaining);
        break;
      } else if (nextSpecial === 0) {
        // If we're at a special character but didn't match, just consume it
        parts.push(remaining[0]);
        remaining = remaining.slice(1);
      } else {
        parts.push(remaining.slice(0, nextSpecial));
        remaining = remaining.slice(nextSpecial);
      }
    }
    
    return parts.length > 0 ? <>{parts}</> : line;
  };
  
  lines.forEach((line, index) => {
    const trimmedLine = line.trim();
    
    // Empty line
    if (!trimmedLine) {
      flushList();
      formatted.push(<div key={`space-${index}`} className="h-3" />);
      return;
    }
    
    // Headings
    if (trimmedLine.startsWith('###')) {
      flushList();
      formatted.push(
        <h3 key={index} className="text-lg font-bold text-gray-900 mt-5 mb-2 flex items-center gap-2">
          <span className="text-purple-600">▸</span>
          {parseInline(trimmedLine.replace(/^###\s*/, ''))}
        </h3>
      );
      return;
    }
    
    if (trimmedLine.startsWith('##')) {
      flushList();
      formatted.push(
        <h2 key={index} className="text-xl font-bold text-gray-900 mt-6 mb-3">
          {parseInline(trimmedLine.replace(/^##\s*/, ''))}
        </h2>
      );
      return;
    }
    
    if (trimmedLine.startsWith('#')) {
      flushList();
      formatted.push(
        <h1 key={index} className="text-2xl font-bold text-gray-900 mt-6 mb-4">
          {parseInline(trimmedLine.replace(/^#\s*/, ''))}
        </h1>
      );
      return;
    }
    
    // Unordered list
    if (trimmedLine.match(/^[-*]\s/)) {
      if (listType !== 'ul') {
        flushList();
        listType = 'ul';
      }
      listItems.push(trimmedLine.replace(/^[-*]\s+/, ''));
      return;
    }
    
    // Ordered list
    if (trimmedLine.match(/^\d+\.\s/)) {
      if (listType !== 'ol') {
        flushList();
        listType = 'ol';
      }
      listItems.push(trimmedLine.replace(/^\d+\.\s+/, ''));
      return;
    }
    
    // Score line - special formatting
    if (trimmedLine.match(/^SCORE:/i)) {
      flushList();
      formatted.push(
        <div key={index} className="text-2xl font-bold text-purple-600 my-4">
          {parseInline(trimmedLine)}
        </div>
      );
      return;
    }
    
    // Regular paragraph
    flushList();
    formatted.push(
      <p key={index} className="text-gray-700 leading-relaxed mb-3">
        {parseInline(trimmedLine)}
      </p>
    );
  });
  
  flushList(); // Flush any remaining list items
  
  return <div className="space-y-1">{formatted}</div>;
};

const getStatusColor = (status: string) => {
  switch (status) {
    case "New Application":
      return "bg-purple-100 text-purple-700";
    case "Under Review":
      return "bg-yellow-100 text-yellow-700";
    case "Review Completed":
      return "bg-blue-100 text-blue-700";
    case "Shortlisted":
      return "bg-green-100 text-green-700";
    case "Interview Scheduled":
      return "bg-blue-100 text-blue-700";
    case "Offer Extended":
      return "bg-green-100 text-green-700";
    case "Hired":
      return "bg-emerald-100 text-emerald-700";
    case "Rejected":
      return "bg-red-100 text-red-700";
    default:
      return "bg-gray-100 text-gray-700";
  }
};

export default function CandidatesPage() {
  const [candidates, setCandidates] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [isProfileDialogOpen, setIsProfileDialogOpen] = useState(false);
  const [isScheduleDialogOpen, setIsScheduleDialogOpen] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState<any>(null);
  const [llmAnalysis, setLlmAnalysis] = useState<string>("");
  const [candidateScore, setCandidateScore] = useState<number | null>(null);
  const [sectionScores, setSectionScores] = useState<{
    workExperience: number | null;
    projects: number | null;
    education: number | null;
    skills: number | null;
    achievements: number | null;
    communication: number | null;
  }>({
    workExperience: null,
    projects: null,
    education: null,
    skills: null,
    achievements: null,
    communication: null,
  });
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isRAGInitialized, setIsRAGInitialized] = useState(false);
  const [ragInitProgress, setRagInitProgress] = useState({ current: 0, total: 0 });
  const [interviewFormData, setInterviewFormData] = useState({
    date: "",
    time: "",
    interviewer: "",
    location: "",
  });

  useEffect(() => {
    // Load applications with instant cache + background refresh
    async function loadData() {
      try {
        // 1. INSTANT: Load from localStorage cache first (no network delay)
        const cachedApps = localStorage.getItem('applications');
        if (cachedApps) {
          const cached = JSON.parse(cachedApps);
          console.log(`⚡ Instantly loaded ${cached.length} candidates from cache`);
          setCandidates(cached);
        }
        
        // 2. BACKGROUND: Refresh from PostgreSQL in parallel
        console.log('🔄 Refreshing from PostgreSQL in background...');
        const [applications, interviews] = await Promise.all([
          storageService.loadApplications(),
          storageService.loadInterviews()
        ]);
        
        console.log(`✅ Refreshed ${applications.length} applications and ${interviews.length} interviews`);
        
        // Check if data was recovered (localStorage was empty but DB had data)
        if (!cachedApps && applications.length > 0) {
          console.log('🔄 Data recovered from PostgreSQL!');
          const message = `✅ Data Recovered!\n\n${applications.length} candidates restored from PostgreSQL.`;
          alert(message);
        }
        
        // Clean up: If candidate has "Interview Scheduled" status but no actual interview, reset to "Under Review"
        const candidatesWithInterviews = new Set(interviews.map((i: any) => i.candidateName));
        
        let needsUpdate = false;
        const cleanedApps = applications.map((app: any) => {
          if (app.status === "Interview Scheduled" && !candidatesWithInterviews.has(app.applicantName)) {
            needsUpdate = true;
            return { ...app, status: "Under Review" };
          }
          return app;
        });
        
        if (needsUpdate) {
          await storageService.saveApplications(cleanedApps);
        }
        
        setCandidates(cleanedApps);
        console.log('✅ Data synchronized');
      } catch (error) {
        console.error('❌ Failed to load data:', error);
        // Don't show alert if we already loaded from cache
        if (!localStorage.getItem('applications')) {
          alert('⚠️ Unable to connect to database. Please check if Docker containers are running:\n\ndocker-compose ps');
        }
      }
    }
    
    loadData();
  }, []);

  const filteredCandidates = candidates.filter(candidate => {
    const matchesSearch = 
      candidate.applicantName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      candidate.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      candidate.jobTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (candidate.skills && candidate.skills.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = selectedStatus === "All" || candidate.status === selectedStatus;
    // Only show candidates in review stages before interview scheduling
    // Once interview is scheduled, they move to Interviews page
    const activeCandidate = (
      candidate.status === "Under Review" || 
      candidate.status === "Review Completed"
    );
    
    // Show review-stage candidates by default, or filter by specific status
    return matchesSearch && (selectedStatus === "All" ? activeCandidate : matchesStatus);
  });

  const handleInitializeRAG = async () => {
    try {
      setIsRAGInitialized(false);
      setRagInitProgress({ current: 0, total: 0 });
      
      await initializeVectorStore((current, total) => {
        setRagInitProgress({ current, total });
      });
      
      setIsRAGInitialized(true);
      console.log('✅ RAG system initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize RAG system:', error);
      alert('Failed to initialize RAG system. Check console for details.');
    }
  };

  const handleViewProfile = (candidate: any) => {
    setSelectedCandidate(candidate);
    setIsProfileDialogOpen(true);
    
    // ALWAYS clear previous analysis to prevent mixing
    setLlmAnalysis("");
    setCandidateScore(null);
    setSectionScores({
      workExperience: null,
      projects: null,
      education: null,
      skills: null,
      achievements: null,
      communication: null,
    });
    
    // Check if analysis already exists for THIS candidate
    if (candidate.aiAnalysis && candidate.aiScore && candidate.aiAnalyzedDate) {
      const cacheAge = Date.now() - new Date(candidate.aiAnalyzedDate).getTime();
      const cacheAgeMinutes = Math.floor(cacheAge / 1000 / 60);
      
      console.log('📋 Found cached analysis for:', candidate.applicantName);
      console.log('  - Cache age:', cacheAgeMinutes, 'minutes');
      console.log('  - Score:', candidate.aiScore);
      console.log('  - Section scores:', candidate.sectionScores);
      console.log('  - Analysis preview:', candidate.aiAnalysis.substring(0, 200) + '...');
      console.log('  - To force re-analyze, clear localStorage and re-upload resume');
      
      setLlmAnalysis(candidate.aiAnalysis);
      setCandidateScore(candidate.aiScore);
      
      // Load section scores if available
      if (candidate.sectionScores) {
        setSectionScores(candidate.sectionScores);
      }
    } else {
      console.log('🔄 Starting FRESH analysis for:', candidate.applicantName);
      console.log('  - No cached analysis found or cache expired');
      // Start LLM analysis
      analyzeCandidateWithLLM(candidate);
    }
  };

  const analyzeCandidateWithLLM = async (candidate: any) => {
    setIsAnalyzing(true);
    setLlmAnalysis("");
    setCandidateScore(null);
    setSectionScores({
      workExperience: null,
      projects: null,
      education: null,
      skills: null,
      achievements: null,
      communication: null,
    });

    try {
      // Get job details for better context and scoring criteria
      const savedJobs = localStorage.getItem("jobOpenings");
      let jobDescription = "";
      let jobRequirements = "";
      let jobScoringCriteria = null;
      let totalPossiblePoints = 0;
      let hasCustomCriteria = false;
      
      if (savedJobs) {
        const jobs = JSON.parse(savedJobs);
        const job = jobs.find((j: any) => j.id === candidate.jobId);
        if (job) {
          jobDescription = job.jobDescription || job.description || "";
          jobRequirements = job.requiredSkills || "";
          jobScoringCriteria = job.scoringCriteria || null;
          
          // Check if job has custom recruitment criteria
          if (jobScoringCriteria) {
            console.log('🎯 Job has custom recruitment criteria:', jobScoringCriteria);
            
            // Calculate total possible points from criteria
            if (jobScoringCriteria.education?.enabled) {
              const maxEducationPoints = Math.max(
                jobScoringCriteria.education.tier1Colleges?.weight || 0,
                jobScoringCriteria.education.tier2Colleges?.weight || 0,
                jobScoringCriteria.education.tier3Colleges?.weight || 0
              );
              totalPossiblePoints += maxEducationPoints;
            }
            
            if (jobScoringCriteria.experience?.enabled) {
              totalPossiblePoints += jobScoringCriteria.experience.maxPoints || 0;
            }
            
            if (jobScoringCriteria.projects?.enabled) {
              totalPossiblePoints += (jobScoringCriteria.projects.githubVerified?.weight || 0) + 
                                     (jobScoringCriteria.projects.originalProjects?.weight || 0);
            }
            
            if (jobScoringCriteria.skills?.enabled && jobScoringCriteria.skills.requiredSkills) {
              const skillsTotal = jobScoringCriteria.skills.requiredSkills.reduce(
                (sum: number, skill: any) => sum + (skill.weight || 0), 
                0
              );
              totalPossiblePoints += skillsTotal;
            }
            
            if (jobScoringCriteria.certifications?.enabled) {
              totalPossiblePoints += (jobScoringCriteria.certifications.weightPerCert || 0) * 
                                     (jobScoringCriteria.certifications.preferredCerts?.length || 1);
            }
            
            if (jobScoringCriteria.customCriteria?.length > 0) {
              const customTotal = jobScoringCriteria.customCriteria.reduce(
                (sum: number, criteria: any) => sum + (criteria.weight || 0),
                0
              );
              totalPossiblePoints += customTotal;
            }
            
            hasCustomCriteria = totalPossiblePoints > 0;
            console.log(`📊 Total possible points for this job: ${totalPossiblePoints}`);
          }
        }
      }

      // Extract resume text from candidate's resume data
      const resumeText = candidate?.resumeData?.extractedText || '';
      const hasResumeText = resumeText && resumeText.length > 50;
      
      console.log('═══════════════════════════════════════════════════════');
      console.log('🔍 CANDIDATE ANALYSIS DEBUG - START');
      console.log('═══════════════════════════════════════════════════════');
      console.log('- Candidate ID:', candidate.id);
      console.log('- Candidate Name:', candidate.applicantName);
      console.log('- Resume file available:', !!candidate.resume);
      console.log('- Resume data object exists:', !!candidate.resumeData);
      console.log('- Resume text extracted:', hasResumeText);
      console.log('- Resume text length:', resumeText.length, 'characters');
      if (resumeText.length > 0) {
        console.log('\n📄 FULL RESUME TEXT (first 2000 chars):');
        console.log('─'.repeat(60));
        console.log(resumeText.substring(0, 2000));
        console.log('─'.repeat(60));
        
        // Check if PROJECTS section exists (handle PDF extraction quirks with spaces)
        const hasProjectsSection = /P\s*R\s*O\s*J\s*E\s*C\s*T\s*S/i.test(resumeText);
        console.log('\n✓ Resume contains "PROJECTS" section:', hasProjectsSection);
        
        if (hasProjectsSection) {
          const projectsMatch = resumeText.match(/P\s*R\s*O\s*J\s*E\s*C\s*T\s*S/i);
          if (projectsMatch) {
            const projectsIndex = projectsMatch.index || 0;
            const endIndex = Math.min(projectsIndex + 1500, resumeText.length);
            console.log('\n📋 PROJECTS SECTION:');
            console.log('─'.repeat(60));
            console.log(resumeText.substring(projectsIndex, endIndex));
            console.log('─'.repeat(60));
          }
        }
      } else {
        console.error('❌ NO RESUME TEXT FOUND!');
        console.log('Resume data:', candidate.resumeData);
      }
      console.log('═══════════════════════════════════════════════════════');

      // 🔥 RAG-BASED ANALYSIS (if resume text available)
      let ragContext = '';
      let ragDetectedProjects: any[] = [];
      let ragDetectedPatterns: any[] = [];
      let ragQuestions: string[] = [];
      let ragRiskScore = 0;

      if (hasResumeText) {
        try {
          console.log('🎯 Running RAG-based generic project detection...');
          const ragAnalysis = await analyzeResumeProjects(resumeText);
          
          ragDetectedProjects = ragAnalysis.genericProjects;
          ragDetectedPatterns = ragAnalysis.aiPatterns;
          ragRiskScore = ragAnalysis.overallRiskScore;
          
          // Build context from RAG results
          ragContext = buildRAGContext(ragDetectedProjects, ragDetectedPatterns);
          
          // Get targeted interview questions
          ragQuestions = getInterviewQuestions(ragDetectedProjects, ragDetectedPatterns);
          
          console.log(`✅ RAG Analysis Complete:`, {
            genericProjects: ragDetectedProjects.length,
            aiPatterns: ragDetectedPatterns.length,
            riskScore: ragRiskScore,
            suggestedQuestions: ragQuestions.length
          });
          
          if (ragDetectedProjects.length > 0) {
            console.log('📊 RAG Detected Patterns (these are PATTERNS, not project names):');
            ragDetectedProjects.forEach((p, i) => {
              console.log(`  ${i + 1}. "${p.match}" pattern - ${Math.round(p.similarity * 100)}% similarity`);
            });
          }
        } catch (error) {
          console.warn('⚠️ RAG analysis failed, continuing without it:', error);
        }

        // 🔍 GITHUB VERIFICATION (if resume text available)
        try {
          console.log('🔍 Running GitHub repository verification...');
          const githubToken = process.env.NEXT_PUBLIC_GITHUB_TOKEN;
          const githubResults = await verifyResumeGitHubRepos(resumeText, githubToken);
          
          if (githubResults.length > 0) {
            const githubRiskScore = calculateGitHubRiskScore(githubResults);
            const githubContext = buildGitHubContext(githubResults);
            
            // Append GitHub results to RAG context
            ragContext += githubContext;
            
            // Boost overall risk score if GitHub shows red flags
            ragRiskScore = Math.max(ragRiskScore, githubRiskScore);
            
            console.log(`✅ GitHub Verification Complete:`, {
              reposChecked: githubResults.length,
              githubRiskScore,
              suspicious: githubResults.filter(r => r.verdict !== 'AUTHENTIC').length,
              usingToken: !!githubToken
            });
            
            console.log('📊 GitHub Repository Details:');
            githubResults.forEach((repo, i) => {
              console.log(`  ${i + 1}. ${repo.repoName}:`);
              console.log(`     - Verdict: ${repo.verdict}`);
              console.log(`     - Commits: ${repo.commitCount}`);
              console.log(`     - Authenticity: ${repo.authenticityScore}/100`);
              console.log(`     - Forked: ${repo.isForked ? 'Yes ⚠️' : 'No ✓'}`);
            });
            
            console.log('\n📝 GitHub Context being added to prompt:');
            console.log(githubContext);
          } else {
            console.log('📭 No GitHub repositories were successfully verified');
            console.log('   (Either no username detected, no repos found, or all returned 404)');
          }
        } catch (error) {
          console.warn('⚠️ GitHub verification failed, continuing without it:', error);
        }
      }

      // Build comprehensive prompt prioritizing resume content
      let prompt = '';
      
      if (hasResumeText) {
        // Calculate maximum allowed score based on RAG detection
        // More lenient scoring - focus on VERY HIGH similarity matches (85%+) only
        let maxAllowedScore = 10;
        let scorePenaltyReason = '';
        
        const veryHighMatches = ragDetectedProjects.filter(p => p.similarity > 0.85).length;
        const highMatches = ragDetectedProjects.filter(p => p.similarity > 0.75).length;
        
        // Only cap score if we have VERY HIGH confidence matches (85%+)
        if (veryHighMatches >= 3) {
          maxAllowedScore = 5;
          scorePenaltyReason = `**🚨 CRITICAL: ${veryHighMatches} projects are 85%+ exact matches to tutorials. MAXIMUM ALLOWED SCORE = 5/10**`;
        } else if (veryHighMatches >= 2) {
          maxAllowedScore = 6;
          scorePenaltyReason = `**⚠️ WARNING: ${veryHighMatches} projects are 85%+ matches to tutorials. MAXIMUM ALLOWED SCORE = 6/10**`;
        } else if (highMatches >= 3) {
          maxAllowedScore = 7;
          scorePenaltyReason = `**⚠️ NOTICE: ${highMatches} projects have 75%+ similarity to tutorials. MAXIMUM ALLOWED SCORE = 7/10**`;
        } else if (ragDetectedProjects.length >= 4) {
          maxAllowedScore = 8;
          scorePenaltyReason = `**ℹ️ INFO: ${ragDetectedProjects.length} projects show some tutorial patterns. MAXIMUM ALLOWED SCORE = 8/10**`;
        }
        
        // Check if GitHub context was populated
        const hasGitHubData = ragContext.includes('GITHUB REPOSITORY VERIFICATION');
        console.log(`\n🔍 GitHub data present in context: ${hasGitHubData}`);
        if (hasGitHubData) {
          console.log('✅ GitHub verification results will be included in LLM prompt');
        }
        
        // BUILD PROMPT BASED ON JOB CRITERIA TYPE
        if (hasCustomCriteria && jobScoringCriteria) {
          // POINTS-BASED SYSTEM (for jobs with custom recruitment criteria)
          let criteriaInstructions = `\n**JOB-SPECIFIC RECRUITMENT CRITERIA (Total: ${totalPossiblePoints} points):**\n\n`;
          
          if (jobScoringCriteria.education?.enabled) {
            criteriaInstructions += `**Education Background:**\n`;
            criteriaInstructions += `- Tier 1 (${jobScoringCriteria.education.tier1Colleges.examples}): ${jobScoringCriteria.education.tier1Colleges.weight} pts\n`;
            criteriaInstructions += `- Tier 2 (${jobScoringCriteria.education.tier2Colleges.examples}): ${jobScoringCriteria.education.tier2Colleges.weight} pts\n`;
            criteriaInstructions += `- Tier 3 (${jobScoringCriteria.education.tier3Colleges.examples}): ${jobScoringCriteria.education.tier3Colleges.weight} pts\n\n`;
          }
          
          if (jobScoringCriteria.experience?.enabled) {
            criteriaInstructions += `**Work Experience:**\n`;
            criteriaInstructions += `- ${jobScoringCriteria.experience.pointsPerYear} pts per year (min: ${jobScoringCriteria.experience.minYears} years, max: ${jobScoringCriteria.experience.maxPoints} pts)\n\n`;
          }
          
          if (jobScoringCriteria.projects?.enabled) {
            const projectsTotal = (jobScoringCriteria.projects.githubVerified?.weight || 0) + (jobScoringCriteria.projects.originalProjects?.weight || 0);
            criteriaInstructions += `**Projects & Portfolio:**\n`;
            criteriaInstructions += `- GitHub Verified: ${jobScoringCriteria.projects.githubVerified.weight} pts per verified repo\n`;
            criteriaInstructions += `- Original Projects: ${jobScoringCriteria.projects.originalProjects.weight} pts per original project\n`;
            if (jobScoringCriteria.projects.tutorialProjects?.penalty) {
              criteriaInstructions += `- Tutorial Projects: ${jobScoringCriteria.projects.tutorialProjects.penalty} pts penalty each\n`;
            }
            criteriaInstructions += `${ragDetectedProjects.length > 0 ? `⚠️ RAG SYSTEM DETECTED: ${ragDetectedProjects.length} projects matching tutorial patterns\n` : ''}\n`;
          }
          
          if (jobScoringCriteria.skills?.enabled && jobScoringCriteria.skills.requiredSkills?.length > 0) {
            criteriaInstructions += `**Required Skills:**\n`;
            jobScoringCriteria.skills.requiredSkills.forEach((skill: any) => {
              criteriaInstructions += `- ${skill.skill}: ${skill.weight} pts\n`;
            });
            criteriaInstructions += `\n`;
          }
          
          if (jobScoringCriteria.customCriteria?.length > 0) {
            criteriaInstructions += `**Custom Criteria:**\n`;
            jobScoringCriteria.customCriteria.forEach((criteria: any) => {
              criteriaInstructions += `- ${criteria.name}: ${criteria.weight} pts${criteria.description ? ` (${criteria.description})` : ''}\n`;
            });
            criteriaInstructions += `\n`;
          }
          
          prompt = `Analyze this candidate's resume for the ${candidate.jobTitle} position using the job's CUSTOM RECRUITMENT CRITERIA.

**INSTRUCTIONS:**
1. Read the resume text below carefully
2. Award points EXACTLY as specified in the recruitment criteria below
3. Extract ALL project names exactly as written
4. Use ONLY information from the resume - do NOT invent anything
5. Calculate total points earned out of ${totalPossiblePoints} possible points
${hasGitHubData ? `6. **REQUIRED**: Use GitHub verification results when scoring Projects\n` : ''}
${ragContext ? `\n═══════════════════════════════════════════════════════════\n${ragContext}\n═══════════════════════════════════════════════════════════\n` : ''}
${criteriaInstructions}
═══════════════════════════════════════════════════════════
RESUME:
═══════════════════════════════════════════════════════════

${resumeText}

═══════════════════════════════════════════════════════════

**PROVIDE POINTS BREAKDOWN IN THIS EXACT FORMAT:**

**POINTS EARNED:**
${jobScoringCriteria.education?.enabled ? `- Education: X/${Math.max(jobScoringCriteria.education.tier1Colleges.weight, jobScoringCriteria.education.tier2Colleges.weight, jobScoringCriteria.education.tier3Colleges.weight)} pts [Which tier and why]\n` : ''}${jobScoringCriteria.experience?.enabled ? `- Work Experience: X/${jobScoringCriteria.experience.maxPoints} pts [Years × points per year]\n` : ''}${jobScoringCriteria.projects?.enabled ? `- Projects: X/${(jobScoringCriteria.projects.githubVerified?.weight || 0) + (jobScoringCriteria.projects.originalProjects?.weight || 0)} pts [Breakdown by project]\n` : ''}${jobScoringCriteria.skills?.enabled && jobScoringCriteria.skills.requiredSkills?.length > 0 ? `- Skills: X/${jobScoringCriteria.skills.requiredSkills.reduce((sum: number, s: any) => sum + s.weight, 0)} pts [List each matching skill]\n` : ''}${jobScoringCriteria.customCriteria?.length > 0 ? jobScoringCriteria.customCriteria.map((c: any) => `- ${c.name}: X/${c.weight} pts\n`).join('') : ''}
**TOTAL SCORE: X/${totalPossiblePoints} points**

**PERCENTAGE: X%** (out of 100%)

**DETAILED BREAKDOWN:**

**1. EDUCATION (${jobScoringCriteria.education?.enabled ? 'Max ' + Math.max(jobScoringCriteria.education.tier1Colleges.weight, jobScoringCriteria.education.tier2Colleges.weight, jobScoringCriteria.education.tier3Colleges.weight) + ' pts' : 'N/A'}):**
[University name, degree, which tier, points awarded with explanation]

**2. WORK EXPERIENCE (${jobScoringCriteria.experience?.enabled ? 'Max ' + jobScoringCriteria.experience.maxPoints + ' pts' : 'N/A'}):**
[Calculate: Years of experience × ${jobScoringCriteria.experience?.pointsPerYear || 0} pts/year, capped at max]
- Company 1: [Role, duration]
- Company 2: [Role, duration]

**3. PROJECTS (${jobScoringCriteria.projects?.enabled ? 'Max ' + ((jobScoringCriteria.projects.githubVerified?.weight || 0) + (jobScoringCriteria.projects.originalProjects?.weight || 0)) + ' pts' : 'N/A'}):**
[List EXACT project names from resume, categorize as verified/original/tutorial]
${hasGitHubData ? `[MANDATORY: Include GitHub verification results]\n` : ''}${ragDetectedProjects.length > 0 ? `⚠️ Apply penalties for ${ragDetectedProjects.length} tutorial-matched projects\n` : ''}

**4. SKILLS MATCH (${jobScoringCriteria.skills?.enabled ? jobScoringCriteria.skills.requiredSkills.reduce((sum: number, s: any) => sum + s.weight, 0) + ' pts' : 'N/A'}):**
[For each required skill, state if found and award points]
${jobScoringCriteria.skills?.requiredSkills?.map((s: any) => `- ${s.skill}: [Found/Not Found] → X/${s.weight} pts\n`).join('') || ''}

${jobScoringCriteria.customCriteria?.length > 0 ? `**5. CUSTOM CRITERIA:**\n${jobScoringCriteria.customCriteria.map((c: any, i: number) => `**${c.name} (${c.weight} pts):**\n[Evaluation]\n\n`).join('')}` : ''}

**SUMMARY:**
[Brief overview of candidate strengths and fit]

**RECOMMENDATION:** [Strong Hire / Hire / Maybe / Pass] with justification based on points earned`;
        } else {
          // SECTION-WISE SCORING (for jobs without custom recruitment criteria)
          prompt = `Analyze this candidate's resume for the ${candidate.jobTitle} position.

**INSTRUCTIONS:**
1. Read the resume text below carefully
2. Score EACH section separately on a scale of 1-10
3. Extract ALL project names exactly as written
4. Use ONLY information from the resume - do NOT invent anything
${ragDetectedProjects.length > 0 ? `5. NOTE: System detected ${ragDetectedProjects.length} patterns matching tutorials - adjust Projects score accordingly\n` : ''}
${hasGitHubData ? `6. **REQUIRED**: Include GitHub verification results in Projects section analysis\n` : ''}
${ragContext ? `\n═══════════════════════════════════════════════════════════\n${ragContext}\n═══════════════════════════════════════════════════════════\n` : ''}

═══════════════════════════════════════════════════════════
RESUME:
═══════════════════════════════════════════════════════════

${resumeText}

═══════════════════════════════════════════════════════════

**PROVIDE SECTION-WISE RATINGS IN THIS EXACT FORMAT:**

**SECTION SCORES:**
- Work Experience: X/10
- Projects: X/10
- Education: X/10
- Skills: X/10
- Achievements: X/10
- Communication: X/10

**OVERALL SCORE: X/10** (average of all sections)

**SUMMARY:**
[Brief overview using actual names/companies from resume]

**1. WORK EXPERIENCE (Score: X/10):**
[Analyze companies, roles, tenure, growth trajectory]
- Company 1: [Details]
- Company 2: [Details]

**2. PROJECTS (Score: X/10):**${ragDetectedProjects.length > 0 ? ` ⚠️ ${ragDetectedProjects.length} patterns detected matching tutorials\n` : ''}
[List each project by EXACT name from resume]
- Project 1: [Analysis]
- Project 2: [Analysis]
${hasGitHubData ? `\n**GitHub Verification:**\n[Include repo authenticity, commit counts, red flags]\n` : ''}

**3. EDUCATION (Score: X/10):**
[University, degree, CGPA, relevant coursework]

**4. SKILLS (Score: X/10):**
[Technical skills, tools, frameworks, proficiency levels]

**5. ACHIEVEMENTS (Score: X/10):**
[Certifications, awards, competitions, publications]

**6. COMMUNICATION (Score: X/10):**
[Resume formatting, clarity, grammar, presentation]

**RECOMMENDATION:** [Hire/Maybe/Pass] with justification`;
        }
      } else {
        // FALLBACK TO APPLICATION DATA
        prompt = `You are an expert HR analyst. Analyze this candidate for the job position.

**FORMATTING INSTRUCTIONS:**
- Start with "SCORE: X/10" on the first line
- Use **bold** for important terms and headers
- Use bullet points with - for lists
- Keep paragraphs concise and structured

⚠️ **NOTE: Resume text not available. Analysis based on application form data only.**

**🎯 JOB REQUIREMENTS:**
- Position: ${candidate.jobTitle}
- Department: ${candidate.department || 'N/A'}
- Required Skills: ${jobRequirements || 'N/A'}
- Job Description: ${jobDescription || 'N/A'}

**👤 CANDIDATE INFORMATION:**
- Name: ${candidate.applicantName}
- Experience Level: ${candidate.experience || 'Not specified'}
- Skills: ${candidate.skills || 'Not specified'}
- Cover Letter: ${candidate.coverLetter || 'No cover letter provided'}

**ANALYSIS FORMAT:**

**SCORE: X/10**

**### 1. OVERALL ASSESSMENT**

[2-3 paragraphs analyzing candidate fit based on available data]

**### 2. KEY STRENGTHS**

- **[Strength 1]**: Explanation
- **[Strength 2]**: Explanation
- **[Strength 3]**: Explanation
- **[Strength 4]**: Explanation

**### 3. AREAS OF CONCERN**

- **[Concern 1]**: Explanation
- **[Concern 2]**: Explanation

**### 4. SKILLS MATCH ANALYSIS**

**Matching Skills:**
- [List skills that match job requirements]

**Potential Gaps:**
- [List potential skill gaps]

**### 5. INTERVIEW QUESTIONS**

1. [Question about stated experience]
2. [Question about technical skills]
3. [Question about career goals]
4. [Question about job requirements]
5. [Behavioral question]

**### 6. RECOMMENDATION**

**Decision: [Strong Hire / Hire / Maybe / Pass]**

[Brief explanation of recommendation]

⚠️ **Note**: Full resume review would provide deeper insights into projects, technical depth, and specific experience.`;
      }

      // Call Ollama API (Company Instance)
      const ollamaEndpoint = process.env.NEXT_PUBLIC_OLLAMA_ENDPOINT || 'http://10.10.10.7:12434';
      const ollamaModel = 'llama3.1:8b'; // Fast model for candidate analysis
      
      console.log('🤖 Sending to Ollama:');
      console.log('- Endpoint:', ollamaEndpoint);
      console.log('- Model:', ollamaModel);
      console.log('- Prompt length:', prompt.length, 'characters');
      console.log('- Resume text included:', hasResumeText);
      const hasProjectsSectionForLog = /P\s*R\s*O\s*J\s*E\s*C\s*T\s*S/i.test(resumeText);
      console.log('- Resume contains "PROJECTS" section:', hasProjectsSectionForLog);
      if (hasProjectsSectionForLog) {
        const projectsMatch = resumeText.match(/P\s*R\s*O\s*J\s*E\s*C\s*T\s*S/i);
        if (projectsMatch && projectsMatch.index !== undefined) {
          const projectsIndex = projectsMatch.index;
          console.log('- Projects section preview:');
          console.log(resumeText.substring(projectsIndex, projectsIndex + 500));
        }
      }
      console.log('- First 1500 chars of prompt:');
      console.log(prompt.substring(0, 1500));
      console.log('═══════════════════════════════════════════════════════');
      
      const response = await fetch(`${ollamaEndpoint}/api/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: ollamaModel,
          prompt: prompt,
          stream: true,
          options: {
            temperature: 0.3,  // Lower temperature for more factual, less creative responses
            top_p: 0.9,
            top_k: 40,
            repeat_penalty: 1.1,
          }
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to connect to Ollama');
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (reader) {
        let analysisText = "";
        let scoreExtracted = false;
        let sectionsExtracted = false;
        let extractedSectionScores: any = null; // Store extracted scores outside state
        
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split('\n').filter(line => line.trim());

          for (const line of lines) {
            try {
              const json = JSON.parse(line);
              if (json.response) {
                analysisText += json.response;
                setLlmAnalysis(analysisText);
                
                // POINTS-BASED SCORING (for jobs with custom criteria)
                if (hasCustomCriteria && !scoreExtracted && analysisText.includes('TOTAL SCORE:')) {
                  const totalScoreMatch = analysisText.match(/TOTAL SCORE:\s*(\d+(?:\.\d+)?)\s*\/\s*(\d+)/i);
                  if (totalScoreMatch) {
                    const earnedPoints = parseFloat(totalScoreMatch[1]);
                    const maxPoints = parseFloat(totalScoreMatch[2]);
                    
                    // Convert points to 0-10 scale for consistency with UI
                    const normalizedScore = (earnedPoints / maxPoints) * 10;
                    setCandidateScore(normalizedScore);
                    
                    console.log(`📊 Points-based score: ${earnedPoints}/${maxPoints} pts → ${normalizedScore.toFixed(1)}/10 normalized`);
                    scoreExtracted = true;
                    
                    // Extract percentage if available
                    const percentageMatch = analysisText.match(/PERCENTAGE:\s*(\d+(?:\.\d+)?)\s*%/i);
                    if (percentageMatch) {
                      console.log(`📈 Percentage: ${percentageMatch[1]}%`);
                    }
                  }
                }
                
                // SECTION-WISE SCORING (for regular jobs)
                if (!hasCustomCriteria && !sectionsExtracted && analysisText.includes('SECTION SCORES:')) {
                  const workExp = analysisText.match(/Work Experience:\s*(\d+(?:\.\d+)?)\s*\/\s*10/i);
                  const projects = analysisText.match(/Projects:\s*(\d+(?:\.\d+)?)\s*\/\s*10/i);
                  const education = analysisText.match(/Education:\s*(\d+(?:\.\d+)?)\s*\/\s*10/i);
                  const skills = analysisText.match(/Skills:\s*(\d+(?:\.\d+)?)\s*\/\s*10/i);
                  const achievements = analysisText.match(/Achievements:\s*(\d+(?:\.\d+)?)\s*\/\s*10/i);
                  const communication = analysisText.match(/Communication:\s*(\d+(?:\.\d+)?)\s*\/\s*10/i);
                  
                  if (workExp && projects && education && skills && achievements && communication) {
                    const scores = {
                      workExperience: parseFloat(workExp[1]),
                      projects: parseFloat(projects[1]),
                      education: parseFloat(education[1]),
                      skills: parseFloat(skills[1]),
                      achievements: parseFloat(achievements[1]),
                      communication: parseFloat(communication[1]),
                    };
                    extractedSectionScores = scores; // Store for saving later
                    setSectionScores(scores);
                    
                    // Calculate average score
                    const avgScore = (scores.workExperience + scores.projects + scores.education + 
                                     scores.skills + scores.achievements + scores.communication) / 6;
                    setCandidateScore(avgScore);
                    sectionsExtracted = true;
                    
                    console.log(`📊 Section-wise scores calculated, average: ${avgScore.toFixed(1)}/10`);
                  }
                }
                
                // Extract overall score as fallback (for both systems)
                if (!scoreExtracted && analysisText.includes('OVERALL SCORE:')) {
                  const scoreMatch = analysisText.match(/OVERALL SCORE:\s*(\d+(?:\.\d+)?)\s*\/\s*10/i);
                  if (scoreMatch) {
                    const score = parseFloat(scoreMatch[1]);
                    if (!sectionsExtracted) {
                      setCandidateScore(score);
                    }
                    scoreExtracted = true;
                  }
                }
              }
            } catch (e) {
              // Skip invalid JSON
            }
          }
        }
        
        // Save analysis to candidate object with section scores and scoring metadata
        const finalScore = candidateScore || (analysisText.match(/OVERALL SCORE:\s*(\d+(?:\.\d+)?)\s*\/\s*10/i)?.[1] ? 
                          parseFloat(analysisText.match(/OVERALL SCORE:\s*(\d+(?:\.\d+)?)\s*\/\s*10/i)![1]) : null);
        
        // Extract total points if points-based scoring was used
        let totalPointsEarned = null;
        if (hasCustomCriteria) {
          const totalScoreMatch = analysisText.match(/TOTAL SCORE:\s*(\d+(?:\.\d+)?)\s*\/\s*(\d+)/i);
          if (totalScoreMatch) {
            totalPointsEarned = {
              earned: parseFloat(totalScoreMatch[1]),
              max: parseFloat(totalScoreMatch[2])
            };
          }
        }
        
        const updatedCandidates = candidates.map(c => {
          if (c.id === candidate.id) {
            return {
              ...c,
              aiAnalysis: analysisText,
              aiScore: finalScore,
              sectionScores: extractedSectionScores, // Use extracted value, not state
              scoringType: hasCustomCriteria ? 'points' : 'sections',
              totalPointsEarned: totalPointsEarned,
              totalPossiblePoints: hasCustomCriteria ? totalPossiblePoints : null,
              aiAnalyzedDate: new Date().toISOString()
            };
          }
          return c;
        });
        
        setCandidates(updatedCandidates);
        await storageService.saveApplications(updatedCandidates);
      }
    } catch (error) {
      console.error('LLM Analysis Error:', error);
      const ollamaEndpoint = process.env.NEXT_PUBLIC_OLLAMA_ENDPOINT || 'http://10.10.10.7:12434';
      const ollamaModel = 'llama3.1:8b';
      setLlmAnalysis(`⚠️ Unable to connect to company Ollama instance.\n\nEndpoint: ${ollamaEndpoint}\nModel: ${ollamaModel}\n\nPlease check:\n1. Are you connected to company VPN (Warp)?\n2. Can you access ${ollamaEndpoint}/api/tags in your browser?\n3. Is the model ${ollamaModel} available?`);
    } finally {
      setIsAnalyzing(false);
    }
  };
const handleScheduleInterview = async () => {
    if (!interviewFormData.date || !interviewFormData.time || !interviewFormData.interviewer) {
      alert("Please fill in all required fields");
      return;
    }

//     try {
//       // Save to backend API
//       const scheduledAt = new Date(`${interviewFormData.date}T${interviewFormData.time}`).toISOString();
//   await api.interviews.create({
//   applicationId: selectedCandidate.id,
//   scheduledAt,
//   meetingLink: interviewFormData.location || 'Virtual',
//   interviewerId: selectedCandidate.id,
//   status: 'SCHEDULED',
//   suggestedQuestions: { interviewer: interviewFormData.interviewer },
// });
try {
      // Fetch real application ID from backend using candidate email
      const allApps = await api.applications.getAll();
      const realApp = allApps.find((a: any) => 
        a.applicant?.email === selectedCandidate.email || 
        a.applicant?.name === selectedCandidate.applicantName
      );

      if (!realApp) {
        alert("Could not find application in database. Please try from the Interviews page.");
        return;
      }

      const scheduledAt = new Date(`${interviewFormData.date}T${interviewFormData.time}`).toISOString();
      await api.interviews.create({
        applicationId: realApp.id,
        scheduledAt,
        meetingLink: interviewFormData.location || 'Virtual',
        interviewerId: realApp.applicantId || realApp.id,
        status: 'SCHEDULED',
        suggestedQuestions: { interviewer: interviewFormData.interviewer },
      });
      // Update candidate status
      const updatedCandidates = candidates.map(c =>
        c.id === selectedCandidate.id ? { ...c, status: "Interview Scheduled" } : c
      );
      setCandidates(updatedCandidates);
      await storageService.saveApplications(updatedCandidates);

      setIsScheduleDialogOpen(false);
      setIsProfileDialogOpen(false);
      setInterviewFormData({ date: "", time: "", interviewer: "", location: "" });
      alert("Interview scheduled successfully!");

    } catch (err) {
      console.error('Failed to schedule interview:', err);
      alert("Failed to schedule interview. Please try again.");
    }
  };
  // const handleScheduleInterview = async () => {
  //   if (!interviewFormData.date || !interviewFormData.time || !interviewFormData.interviewer) {
  //     alert("Please fill in all required fields");
  //     return;
  //   }

  //   const newInterview = {
  //     id: Date.now(),
  //     candidateName: selectedCandidate.applicantName,
  //     position: selectedCandidate.jobTitle,
  //     interviewType: "Technical Round",
  //     date: interviewFormData.date,
  //     time: interviewFormData.time,
  //     duration: "60",
  //     interviewer: interviewFormData.interviewer,
  //     location: interviewFormData.location || "Virtual",
  //     status: "Scheduled",
  //   };

  //   const savedInterviews = JSON.parse(localStorage.getItem("interviews") || "[]");
  //   localStorage.setItem("interviews", JSON.stringify([...savedInterviews, newInterview]));

  //   // Update candidate status
  //   const updatedCandidates = candidates.map(c => 
  //     c.id === selectedCandidate.id ? { ...c, status: "Interview Scheduled" } : c
  //   );
  //   setCandidates(updatedCandidates);
  //   await storageService.saveApplications(updatedCandidates);

  //   setIsScheduleDialogOpen(false);
  //   setIsProfileDialogOpen(false);
  //   setInterviewFormData({ date: "", time: "", interviewer: "", location: "" });
  //   alert("Interview scheduled successfully!");
  // };

  // const handleDeleteCandidate = async (candidateId: number) => {
  //   if (confirm("Are you sure you want to delete this candidate?")) {
  //     const updatedCandidates = candidates.filter(c => c.id !== candidateId);
  //     setCandidates(updatedCandidates);
  //     await storageService.saveApplications(updatedCandidates);
  //   }
  // };
  const handleDeleteCandidate = async (candidateId: any) => {
    if (confirm("Are you sure you want to delete this candidate?")) {
      try {
        await api.applications.delete(candidateId);
        const updatedCandidates = candidates.filter(c => c.id !== candidateId);
        setCandidates(updatedCandidates);
        await storageService.saveApplications(updatedCandidates);
      } catch (err) {
        console.error('Failed to delete candidate:', err);
        alert("Failed to delete candidate. Please try again.");
      }
    }
  };

  // const handleDownloadResume = (candidate: any) => {
  //   if (candidate.resumeData && candidate.resumeData.data) {
  //     // Download from stored base64 data
  //     const link = document.createElement('a');
  //     link.href = candidate.resumeData.data;
  //     link.download = candidate.resumeData.name;
  //     document.body.appendChild(link);
  //     link.click();
  //     document.body.removeChild(link);
  //   } else if (candidate.resume) {
  //     // Fallback: alert that file needs to be re-uploaded
  //     alert("Resume file needs to be re-uploaded with the new system. Original filename: " + candidate.resume);
  //   } else {
  //     alert("Resume not available for download");
  //   }
  // };
const handleDownloadResume = (candidate: any) => {
  if (candidate.resumeData && candidate.resumeData.data) {
    const link = document.createElement('a');
    link.href = candidate.resumeData.data;
    link.download = candidate.resumeData.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } else if (candidate.resume) {
    if (candidate.resume.startsWith('http')) {
      window.open(candidate.resume, '_blank');
    } else {
      // const resumeUrl = `http://localhost:3001/uploads/resumes/${candidate.resume}`;
      // window.open(resumeUrl, '_blank');
      const cleanFilename = candidate.resume.replace(/\.+$/, ''); // remove trailing dots
const resumeUrl = `http://localhost:3001/uploads/resumes/${cleanFilename}`;
window.open(resumeUrl, '_blank');
    }
  } else {
    alert("No resume available for download");
  }
};
  const handleRejectCandidate = async () => {
    if (!confirm("Are you sure you want to reject this candidate?")) return;
    
    const updatedCandidates = candidates.map(c => {
      if (c.id === selectedCandidate.id) {
        return { ...c, status: "Rejected" };
      }
      return c;
    });
    setCandidates(updatedCandidates);
    await storageService.saveApplications(updatedCandidates);
    setSelectedCandidate({ ...selectedCandidate, status: "Rejected" });
    setIsProfileDialogOpen(false);
    alert("Candidate has been rejected.");
  };

  const handleStatusChange = async (candidateId: number, newStatus: string) => {
    const updatedCandidates = candidates.map(c => {
      if (c.id === candidateId) {
        return { ...c, status: newStatus };
      }
      return c;
    });
    setCandidates(updatedCandidates);
    await storageService.saveApplications(updatedCandidates);
  };

  return (
    <>
      <Navbar />
      <main className="bg-gray-50 min-h-screen p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-6 animate-fade-in">
            <h1 className="text-2xl font-semibold text-gray-900">Candidates</h1>
            <p className="text-gray-600 mt-1">Manage and review all candidate applications</p>
          </div>

          {/* Search and Filter */}
          <Card className="mb-6 shadow-sm">
            <CardContent className="p-4">
              <div className="flex gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <Input
                    type="text"
                    placeholder="Search by name, email, position, or skills..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <select
                  className="px-4 py-2 border rounded-md bg-white"
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                >
                  <option value="All">All Active</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Review Completed">Review Completed</option>
                  <option value="Interview Scheduled">Interview Scheduled</option>
                  <option value="Offer Extended">Offer Extended</option>
                  <option value="Hired">Hired</option>
                  <option value="Rejected">Rejected</option>
                </select>
                <Button 
                  variant={isRAGInitialized ? "outline" : "default"}
                  onClick={handleInitializeRAG}
                  disabled={ragInitProgress.total > 0 && ragInitProgress.current < ragInitProgress.total}
                >
                  <Database className="h-4 w-4 mr-2" />
                  {ragInitProgress.total > 0 && ragInitProgress.current < ragInitProgress.total
                    ? `Initializing... ${ragInitProgress.current}/${ragInitProgress.total}`
                    : isRAGInitialized
                    ? "RAG Ready ✓"
                    : "Initialize RAG"}
                </Button>
                <Button variant="outline">
                  <Filter className="h-4 w-4 mr-2" />
                  More Filters
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Candidate Cards */}
          <div className="grid gap-4">
            {filteredCandidates.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <Briefcase className="h-16 w-16 mx-auto text-gray-300 mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">No Candidates Yet</h3>
                  <p className="text-gray-600">Candidates who apply to job openings will appear here</p>
                </CardContent>
              </Card>
            ) : (
              filteredCandidates.map((candidate, index) => (
              <Card key={candidate.id} className="hover:shadow-md transition-all duration-300 animate-fade-in-up" style={{animationDelay: `${index * 0.1}s`}}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex gap-4 flex-1">
                      {/* Avatar */}
                      {candidate.profilePicture ? (
                        <div className="h-16 w-16 rounded-full overflow-hidden shrink-0">
                          <img 
                            src={candidate.profilePicture} 
                            alt={candidate.applicantName}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="h-16 w-16 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white text-xl font-bold shrink-0">
                          {candidate.applicantName.split(" ").map((n: string) => n[0]).join("")}
                        </div>
                      )}

                      {/* Candidate Info */}
                      <div className="flex-1">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-xl font-semibold text-gray-900">
                                {candidate.applicantName}
                              </h3>
                              {(candidate as any).aiResumeQuality && (
                                <div className="relative group">
                                  <Badge 
                                    className={`text-xs flex items-center gap-1 cursor-help ${
                                      (candidate as any).aiResumeQuality === 'green' 
                                        ? 'bg-green-100 text-green-700 border-green-300' :
                                      (candidate as any).aiResumeQuality === 'yellow' 
                                        ? 'bg-yellow-100 text-yellow-700 border-yellow-300' :
                                        'bg-red-100 text-red-700 border-red-300'
                                    }`}
                                  >
                                    <span className={`h-2 w-2 rounded-full ${
                                      (candidate as any).aiResumeQuality === 'green' ? 'bg-green-500' :
                                      (candidate as any).aiResumeQuality === 'yellow' ? 'bg-yellow-500' :
                                      'bg-red-500'
                                    }`} />
                                    AI: {(candidate as any).aiResumeQuality === 'green' ? 'Approved' : 
                                         (candidate as any).aiResumeQuality === 'yellow' ? 'Warning' : 'Flagged'}
                                  </Badge>
                                  {(candidate as any).aiResumeWarning && (
                                    <div className="absolute left-0 top-full mt-1 hidden group-hover:block z-10 w-64 p-2 bg-gray-900 text-white text-xs rounded shadow-lg">
                                      {(candidate as any).aiResumeWarning}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                            <p className="text-blue-600 font-medium">{candidate.jobTitle}</p>
                          </div>
                          <select
                            value={candidate.status}
                            onChange={(e) => handleStatusChange(candidate.id, e.target.value)}
                            className={`px-3 py-1 rounded-full text-xs font-medium border-0 cursor-pointer ${
                              candidate.status === "Under Review" ? "bg-yellow-100 text-yellow-700" :
                              candidate.status === "Review Completed" ? "bg-blue-100 text-blue-700" :
                              "bg-gray-100 text-gray-700"
                            }`}
                          >
                            <option value="Under Review">Under Review</option>
                            <option value="Review Completed">Review Completed</option>
                          </select>
                        </div>

                        <div className="grid grid-cols-2 gap-3 mb-4">
                          <div className="flex items-center text-sm text-gray-600">
                            <Mail className="h-4 w-4 mr-2" />
                            {candidate.email}
                          </div>
                          <div className="flex items-center text-sm text-gray-600">
                            <Phone className="h-4 w-4 mr-2" />
                            {candidate.phone}
                          </div>
                          <div className="flex items-center text-sm text-gray-600">
                            <MapPin className="h-4 w-4 mr-2" />
                            {candidate.currentLocation || candidate.location}
                          </div>
                          <div className="text-sm text-gray-600">
                            Experience: <span className="font-medium">{candidate.experience || 'Not specified'}</span>
                          </div>
                        </div>

                        {candidate.skills && (
                          <div className="mb-4">
                            <div className="text-sm text-gray-600 mb-2">Skills:</div>
                            <div className="flex flex-wrap gap-2">
                              {candidate.skills.split(',').map((skill: string, index: number) => (
                                <Badge key={index} variant="outline" className="text-xs">
                                  {skill.trim()}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <span className="text-sm text-gray-500">
                              Applied {candidate.appliedDate && candidate.appliedDate !== 'Invalid Date' 
  ? new Date(candidate.appliedDate).toLocaleDateString() 
  : new Date(candidate.submittedAt || Date.now()).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="flex gap-2">
                            {candidate.resume && (
                              <Button variant="outline" size="sm" onClick={() => handleDownloadResume(candidate)}>
                                <Download className="h-4 w-4 mr-2" />
                                Resume
                              </Button>
                            )}
                            <Button size="sm" onClick={() => handleViewProfile(candidate)}>
                              <Eye className="h-4 w-4 mr-2" />
                              View Profile
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => handleDeleteCandidate(candidate.id)}>
                              <Trash2 className="h-4 w-4 text-red-500" />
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
        </div>
      </main>

      {/* Candidate Profile Dialog */}
      <Dialog open={isProfileDialogOpen} onOpenChange={setIsProfileDialogOpen}>
        <DialogContent className="max-w-4xl bg-white text-gray-900 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl text-gray-900 flex items-center gap-3">
              {selectedCandidate?.profilePicture ? (
                <div className="h-12 w-12 rounded-full overflow-hidden">
                  <img 
                    src={selectedCandidate.profilePicture} 
                    alt="Profile" 
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <div className="h-12 w-12 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white text-lg font-bold">
                  {selectedCandidate?.applicantName.split(" ").map((n: string) => n[0]).join("")}
                </div>
              )}
              <div>
                <div>{selectedCandidate?.applicantName}</div>
                <div className="text-sm font-normal text-gray-600">{selectedCandidate?.jobTitle}</div>
              </div>
            </DialogTitle>
          </DialogHeader>

          {selectedCandidate && (
            <div className="space-y-6 mt-4">
              {/* Status Badge */}
              <div className="flex items-center justify-between pb-4 border-b">
                <Badge className={getStatusColor(selectedCandidate.status) + " text-sm px-4 py-2"}>
                  {selectedCandidate.status}
                </Badge>
                <div className="text-sm text-gray-600">
                  <Calendar className="h-4 w-4 inline mr-1" />
                  Applied on {new Date(selectedCandidate.appliedDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                </div>
              </div>

              {/* Contact Information */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Mail className="h-5 w-5 text-teal-600" />
                  Contact Information
                </h3>
                <div className="grid grid-cols-2 gap-4 bg-gray-50 rounded-lg p-4">
                  <div>
                    <div className="text-xs text-gray-600 mb-1">Email Address</div>
                    <div className="flex items-center text-sm font-medium text-gray-900">
                      <Mail className="h-4 w-4 mr-2 text-gray-400" />
                      {selectedCandidate.email}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600 mb-1">Phone Number</div>
                    <div className="flex items-center text-sm font-medium text-gray-900">
                      <Phone className="h-4 w-4 mr-2 text-gray-400" />
                      {selectedCandidate.phone}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600 mb-1">Current Location</div>
                    <div className="flex items-center text-sm font-medium text-gray-900">
                      <MapPin className="h-4 w-4 mr-2 text-gray-400" />
                      {selectedCandidate.currentLocation || selectedCandidate.location || 'Not specified'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600 mb-1">Experience</div>
                    <div className="flex items-center text-sm font-medium text-gray-900">
                      <Award className="h-4 w-4 mr-2 text-gray-400" />
                      {selectedCandidate.experience || 'Not specified'}
                    </div>
                  </div>
                </div>
              </div>



              {/* Job Details */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Briefcase className="h-5 w-5 text-teal-600" />
                  Application Details
                </h3>
                <div className="grid grid-cols-2 gap-4 bg-gray-50 rounded-lg p-4">
                  <div>
                    <div className="text-xs text-gray-600 mb-1">Position Applied</div>
                    <div className="text-sm font-medium text-gray-900">{selectedCandidate.jobTitle}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600 mb-1">Department</div>
                    <div className="text-sm font-medium text-gray-900">{selectedCandidate.department}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600 mb-1">Job Location</div>
                    <div className="text-sm font-medium text-gray-900">{selectedCandidate.location}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600 mb-1">Job Type</div>
                    <div className="text-sm font-medium text-gray-900">{selectedCandidate.jobType}</div>
                  </div>
                  {selectedCandidate.salary && selectedCandidate.salary !== 'None' && (
                    <div>
                      <div className="text-xs text-gray-600 mb-1">Salary Range</div>
                      <div className="text-sm font-medium text-gray-900">{selectedCandidate.salary}</div>
                    </div>
                  )}
                </div>
              </div>

              {/* Skills */}
              {selectedCandidate.skills && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <Award className="h-5 w-5 text-teal-600" />
                    Skills & Expertise
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedCandidate.skills.split(',').map((skill: string, index: number) => (
                      <Badge key={index} variant="outline" className="px-3 py-1 text-sm">
                        {skill.trim()}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Cover Letter */}
              {selectedCandidate.coverLetter && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <FileText className="h-5 w-5 text-teal-600" />
                    Cover Letter
                  </h3>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                      {selectedCandidate.coverLetter}
                    </p>
                  </div>
                </div>
              )}

              {/* Resume */}
              {selectedCandidate.resume && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <FileText className="h-5 w-5 text-teal-600" />
                    Resume/CV
                  </h3>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 bg-blue-100 rounded-lg flex items-center justify-center">
                          <FileText className="h-5 w-5 text-blue-600" />
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">{selectedCandidate.resume}</div>
                          <div className="text-xs text-gray-600">Resume Document</div>
                        </div>
                      </div>
                      <Button variant="outline" size="sm" onClick={() => handleDownloadResume(selectedCandidate)}>
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* AI-Powered Analysis */}
              <div className="border-t pt-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-purple-600" />
                    AI-Powered Candidate Analysis
                    {isAnalyzing && <Loader2 className="h-4 w-4 animate-spin text-purple-600" />}
                  </h3>
                  {selectedCandidate?.resumeData?.extractedText && selectedCandidate.resumeData.extractedText.length > 50 ? (
                    <Badge className="bg-green-100 text-green-700 border-green-300">
                      <FileText className="h-3 w-3 mr-1" />
                      Using Resume Content
                    </Badge>
                  ) : (
                    <Badge className="bg-blue-100 text-blue-700 border-blue-300">
                      <FileText className="h-3 w-3 mr-1" />
                      Using Application Data
                    </Badge>
                  )}
                </div>

                {/* Points-Based Scoring Display (for jobs with custom criteria) */}
                {selectedCandidate?.scoringType === 'points' && selectedCandidate?.totalPointsEarned && (
                  <div className="mb-4 bg-gradient-to-r from-purple-50 to-blue-50 border-2 border-purple-300 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <svg className="h-5 w-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946A3.42 3.42 0 017.835 4.697z" />
                        </svg>
                        <span className="font-semibold text-purple-900">Custom Recruitment Criteria Applied</span>
                      </div>
                      <span className="text-xs bg-purple-200 text-purple-800 px-2 py-1 rounded-full font-medium">
                        Points-Based Scoring
                      </span>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-4xl font-bold text-purple-700">
                        {selectedCandidate.totalPointsEarned.earned.toFixed(1)}
                      </span>
                      <span className="text-2xl text-purple-600">/ {selectedCandidate.totalPossiblePoints}</span>
                      <span className="text-lg text-purple-500 ml-2">points</span>
                      <span className="ml-auto text-sm text-purple-600 font-semibold">
                        ({((selectedCandidate.totalPointsEarned.earned / selectedCandidate.totalPossiblePoints) * 100).toFixed(1)}%)
                      </span>
                    </div>
                    <div className="mt-3 h-3 bg-purple-200 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-purple-500 to-blue-500 rounded-full transition-all duration-500"
                        style={{ width: `${(selectedCandidate.totalPointsEarned.earned / selectedCandidate.totalPossiblePoints) * 100}%` }}
                      />
                    </div>
                    <p className="text-xs text-purple-700 mt-2 text-center font-medium">
                      Scored based on job-specific recruitment criteria defined by admin
                    </p>
                  </div>
                )}

                {/* Score Badge (Normalized 0-10 score - only for non-points scoring) */}
                {candidateScore !== null && selectedCandidate?.scoringType !== 'points' && (
                  <div className="mb-4 flex items-center gap-3">
                    <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full font-semibold text-lg border-2 ${
                      candidateScore >= 8 ? 'bg-green-50 text-green-700 border-green-300' :
                      candidateScore >= 6 ? 'bg-yellow-50 text-yellow-700 border-yellow-300' :
                      candidateScore >= 4 ? 'bg-orange-50 text-orange-700 border-orange-300' :
                      'bg-red-50 text-red-700 border-red-300'
                    }`}>
                      <span className="text-2xl font-bold">{candidateScore.toFixed(1)}</span>
                      <span className="text-sm opacity-75">/ 10</span>
                    </div>
                    <div className="flex-1">
                      <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-500 ${
                            candidateScore >= 8 ? 'bg-green-500' :
                            candidateScore >= 6 ? 'bg-yellow-500' :
                            candidateScore >= 4 ? 'bg-orange-500' :
                            'bg-red-500'
                          }`}
                          style={{ width: `${(candidateScore / 10) * 100}%` }}
                        />
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {candidateScore >= 8 ? 'Excellent Match' :
                         candidateScore >= 6 ? 'Good Match' :
                         candidateScore >= 4 ? 'Fair Match' :
                         'Below Expectations'}
                      </p>
                    </div>
                  </div>
                )}

                {/* Section-wise Scores Display (only for section-based scoring) */}
                {selectedCandidate?.scoringType !== 'points' && sectionScores.workExperience !== null && (
                  <div className="bg-white rounded-xl shadow-sm border border-purple-200 p-6 mb-4">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                      <svg className="h-5 w-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                      Section-wise Performance
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      {/* Work Experience */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium text-gray-700">💼 Work Experience</span>
                          <span className="text-sm font-bold text-purple-600">{sectionScores.workExperience?.toFixed(1)}/10</span>
                        </div>
                        <div className="h-2.5 bg-gray-200 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-500 ${
                              (sectionScores.workExperience || 0) >= 8 ? 'bg-green-500' :
                              (sectionScores.workExperience || 0) >= 6 ? 'bg-yellow-500' :
                              (sectionScores.workExperience || 0) >= 4 ? 'bg-orange-500' :
                              'bg-red-500'
                            }`}
                            style={{ width: `${((sectionScores.workExperience || 0) / 10) * 100}%` }}
                          />
                        </div>
                      </div>

                      {/* Projects */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium text-gray-700">🚀 Projects</span>
                          <span className="text-sm font-bold text-purple-600">{sectionScores.projects?.toFixed(1)}/10</span>
                        </div>
                        <div className="h-2.5 bg-gray-200 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-500 ${
                              (sectionScores.projects || 0) >= 8 ? 'bg-green-500' :
                              (sectionScores.projects || 0) >= 6 ? 'bg-yellow-500' :
                              (sectionScores.projects || 0) >= 4 ? 'bg-orange-500' :
                              'bg-red-500'
                            }`}
                            style={{ width: `${((sectionScores.projects || 0) / 10) * 100}%` }}
                          />
                        </div>
                      </div>

                      {/* Education */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium text-gray-700">🎓 Education</span>
                          <span className="text-sm font-bold text-purple-600">{sectionScores.education?.toFixed(1)}/10</span>
                        </div>
                        <div className="h-2.5 bg-gray-200 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-500 ${
                              (sectionScores.education || 0) >= 8 ? 'bg-green-500' :
                              (sectionScores.education || 0) >= 6 ? 'bg-yellow-500' :
                              (sectionScores.education || 0) >= 4 ? 'bg-orange-500' :
                              'bg-red-500'
                            }`}
                            style={{ width: `${((sectionScores.education || 0) / 10) * 100}%` }}
                          />
                        </div>
                      </div>

                      {/* Skills */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium text-gray-700">⚡ Skills</span>
                          <span className="text-sm font-bold text-purple-600">{sectionScores.skills?.toFixed(1)}/10</span>
                        </div>
                        <div className="h-2.5 bg-gray-200 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-500 ${
                              (sectionScores.skills || 0) >= 8 ? 'bg-green-500' :
                              (sectionScores.skills || 0) >= 6 ? 'bg-yellow-500' :
                              (sectionScores.skills || 0) >= 4 ? 'bg-orange-500' :
                              'bg-red-500'
                            }`}
                            style={{ width: `${((sectionScores.skills || 0) / 10) * 100}%` }}
                          />
                        </div>
                      </div>

                      {/* Achievements */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium text-gray-700">🏆 Achievements</span>
                          <span className="text-sm font-bold text-purple-600">{sectionScores.achievements?.toFixed(1)}/10</span>
                        </div>
                        <div className="h-2.5 bg-gray-200 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-500 ${
                              (sectionScores.achievements || 0) >= 8 ? 'bg-green-500' :
                              (sectionScores.achievements || 0) >= 6 ? 'bg-yellow-500' :
                              (sectionScores.achievements || 0) >= 4 ? 'bg-orange-500' :
                              'bg-red-500'
                            }`}
                            style={{ width: `${((sectionScores.achievements || 0) / 10) * 100}%` }}
                          />
                        </div>
                      </div>

                      {/* Communication */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium text-gray-700">💬 Communication</span>
                          <span className="text-sm font-bold text-purple-600">{sectionScores.communication?.toFixed(1)}/10</span>
                        </div>
                        <div className="h-2.5 bg-gray-200 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-500 ${
                              (sectionScores.communication || 0) >= 8 ? 'bg-green-500' :
                              (sectionScores.communication || 0) >= 6 ? 'bg-yellow-500' :
                              (sectionScores.communication || 0) >= 4 ? 'bg-orange-500' :
                              'bg-red-500'
                            }`}
                            style={{ width: `${((sectionScores.communication || 0) / 10) * 100}%` }}
                          />
                        </div>
                      </div>
                    </div>
                    
                    {/* Average Calculation Info */}
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <p className="text-xs text-gray-500 text-center">
                        Overall Score ({candidateScore?.toFixed(1)}/10) = Average of all sections
                      </p>
                    </div>
                  </div>
                )}

                <div className="bg-white rounded-xl shadow-sm border border-purple-200 overflow-hidden">
                  {isAnalyzing && !llmAnalysis && (
                    <div className="flex items-center justify-center py-12 bg-gradient-to-br from-purple-50 to-blue-50">
                      <div className="text-center">
                        <Loader2 className="h-10 w-10 animate-spin text-purple-600 mx-auto mb-4" />
                        <p className="text-base font-medium text-gray-700">Analyzing candidate profile with AI...</p>
                        <p className="text-sm text-gray-500 mt-2">Extracting insights from resume and application</p>
                      </div>
                    </div>
                  )}
                  
                  {llmAnalysis && (
                    <div className="p-6 bg-gradient-to-br from-purple-50/30 to-blue-50/30">
                      <div className="bg-white rounded-lg p-6 shadow-sm">
                        {formatMarkdown(llmAnalysis)}
                      </div>
                    </div>
                  )}

                  {!isAnalyzing && !llmAnalysis && (
                    <div className="text-center py-12 bg-gradient-to-br from-purple-50 to-blue-50">
                      <Sparkles className="h-10 w-10 text-purple-400 mx-auto mb-3" />
                      <p className="text-sm font-medium text-gray-600">AI Analysis will appear here</p>
                      <p className="text-xs text-gray-500 mt-1">Comprehensive candidate evaluation</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4 border-t">
                <Button variant="outline" className="flex-1" onClick={() => setIsProfileDialogOpen(false)}>
                  Close
                </Button>
                {selectedCandidate?.status !== "Hired" && selectedCandidate?.status !== "Rejected" && (
                  <>
                    <Button 
                      variant="outline"
                      className="flex-1 border-red-600 text-red-600 hover:bg-red-50" 
                      onClick={handleRejectCandidate}
                    >
                      Reject Candidate
                    </Button>
                    {(selectedCandidate?.status === "Under Review" ||
                      selectedCandidate?.status === "Review Completed") && (
                      <Button 
                        className="flex-1 bg-green-600 hover:bg-green-700" 
                        onClick={() => {
                          setIsProfileDialogOpen(false);
                          setIsScheduleDialogOpen(true);
                        }}
                      >
                        Schedule Interview
                      </Button>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Schedule Interview Dialog */}
      <Dialog open={isScheduleDialogOpen} onOpenChange={setIsScheduleDialogOpen}>
        <DialogContent className="max-w-2xl bg-white text-gray-900">
          <DialogHeader>
            <DialogTitle className="text-gray-900">Schedule Interview for {selectedCandidate?.applicantName}</DialogTitle>
            <p className="text-sm text-gray-600 mt-1">{selectedCandidate?.jobTitle}</p>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-gray-900">Interview Date *</Label>
                <Input
                  type="date"
                  value={interviewFormData.date}
                  onChange={(e) => setInterviewFormData({ ...interviewFormData, date: e.target.value })}
                  className="bg-white text-gray-900"
                />
              </div>
              <div>
                <Label className="text-gray-900">Interview Time *</Label>
                <Input
                  type="time"
                  value={interviewFormData.time}
                  onChange={(e) => setInterviewFormData({ ...interviewFormData, time: e.target.value })}
                  className="bg-white text-gray-900"
                />
              </div>
            </div>
            <div>
              <Label className="text-gray-900">Interviewer *</Label>
              <Input
                value={interviewFormData.interviewer}
                onChange={(e) => setInterviewFormData({ ...interviewFormData, interviewer: e.target.value })}
                className="bg-white text-gray-900"
                placeholder="Interviewer name"
              />
            </div>
            <div>
              <Label className="text-gray-900">Location/Meeting Link</Label>
              <Input
                value={interviewFormData.location}
                onChange={(e) => setInterviewFormData({ ...interviewFormData, location: e.target.value })}
                className="bg-white text-gray-900"
                placeholder="Zoom link, office room, etc."
              />
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <Button variant="outline" onClick={() => setIsScheduleDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleScheduleInterview} className="bg-green-600 hover:bg-green-700">
                Schedule Interview
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

