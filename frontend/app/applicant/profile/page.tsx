"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { LogOut, LayoutGrid, Upload, Save, Mail, Phone, MapPin, Briefcase, GraduationCap, Award, X, FileText } from "lucide-react";

// PDF text extraction helper with local worker
const extractTextFromPDF = async (file: File): Promise<string> => {
  try {
    console.log('🔄 Starting PDF text extraction...');
    console.log('📄 File:', file.name, 'Size:', file.size, 'Type:', file.type);
    
    const pdfjsLib = await import('pdfjs-dist');
    
    // Use local worker - no external CDN needed
    pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';
    console.log('📦 Using local PDF worker');

    const arrayBuffer = await file.arrayBuffer();
    console.log('✅ File buffer loaded:', arrayBuffer.byteLength, 'bytes');
    
    const loadingTask = pdfjsLib.getDocument({ 
      data: arrayBuffer,
      verbosity: 0
    });
    
    const pdf = await loadingTask.promise;
    console.log('📖 PDF loaded:', pdf.numPages, 'pages');
    
    let fullText = '';
    
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map((item: any) => item.str).join(' ');
      fullText += pageText + '\n';
      console.log(`📄 Page ${i}/${pdf.numPages}: ${pageText.length} characters extracted`);
    }
    
    const trimmedText = fullText.trim();
    console.log('✅ COMPLETE: Total text extracted:', trimmedText.length, 'characters');
    console.log('📝 First 300 chars:', trimmedText.substring(0, 300));
    
    if (trimmedText.length === 0) {
      console.warn('⚠️ WARNING: PDF loaded but no text extracted. This might be a scanned/image PDF.');
    }
    
    return trimmedText;
  } catch (error) {
    console.error('❌ ERROR extracting PDF text:', error);
    console.error('Error details:', {
      message: (error as Error)?.message,
      stack: (error as Error)?.stack
    });
    
    // Return empty string - continue without extraction
    return '';
  }
};

export default function ProfilePage() {
  // const [profile, setProfile] = useState({
  //   fullName: "",
  //   email: "",
  //   phone: "",
  //   location: "",
  //   currentTitle: "",
  //   yearsOfExperience: "",
  //   skills: [] as string[],
  //   education: "",
  //   university: "",
  //   graduationYear: "",
  //   about: "",
  //   profilePicture: "",
  //   resume: "",
  //   resumeData: null as any,
  // });
  const [profile, setProfile] = useState({
    fullName: "",
    email: "",
    phone: "",
    location: "",
    linkedinUrl: "",
    currentTitle: "",
    yearsOfExperience: "",
    skills: [] as string[],
    education: "",
    university: "",
    graduationYear: "",
    about: "",
    profilePicture: "",
    resume: "",
    resumeData: null as any,
  });

  // const [resumeFile, setResumeFile] = useState<File | null>(null);
  // const [profilePictureFile, setProfilePictureFile] = useState<File | null>(null);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
const [profilePictureFile, setProfilePictureFile] = useState<File | null>(null);
const [newSkill, setNewSkill] = useState("");
const [showSkillInput, setShowSkillInput] = useState(false);

  // useEffect(() => {
  //   // Load profile from localStorage
  //   const savedProfile = localStorage.getItem("userProfile");
  //   if (savedProfile) {
  //     setProfile(JSON.parse(savedProfile));
  //   }
  // }, []);
  // useEffect(() => {
  //   // Load profile from localStorage first
  //   const savedProfile = localStorage.getItem("userProfile");
  //   if (savedProfile) {
  //     setProfile(JSON.parse(savedProfile));
  //     return;
  //   }
    
  //   // If no saved profile, auto-fill from registration data
  //   const registeredName = localStorage.getItem("registeredName");
  //   const registeredEmail = localStorage.getItem("registeredEmail");
  //   const registeredPhone = localStorage.getItem("registeredPhone");
    
  //   if (registeredName || registeredEmail) {
  //     setProfile(prev => ({
  //       ...prev,
  //       fullName: registeredName || "",
  //       email: registeredEmail || "",
  //       phone: registeredPhone || "",
  //     }));
  //   }
  // }, []);
  useEffect(() => {
    const loggedInEmail = localStorage.getItem("registeredEmail");
    
    // Try to load profile specific to this email
    const profileKey = loggedInEmail ? `userProfile_${loggedInEmail}` : "userProfile";
    const savedProfile = localStorage.getItem(profileKey);
    
    // if (savedProfile) {
    //   setProfile(JSON.parse(savedProfile));
    //   return;
    // }
    if (savedProfile) {
      const parsed = JSON.parse(savedProfile);
      setProfile({
        fullName: parsed.fullName || "",
        email: parsed.email || "",
        phone: parsed.phone || "",
        location: parsed.location || "",
        linkedinUrl: parsed.linkedinUrl || "",
        currentTitle: parsed.currentTitle || "",
        yearsOfExperience: parsed.yearsOfExperience || "",
        skills: parsed.skills || [],
        education: parsed.education || "",
        university: parsed.university || "",
        graduationYear: parsed.graduationYear || "",
        about: parsed.about || "",
        profilePicture: parsed.profilePicture || "",
        resume: parsed.resume || "",
        resumeData: parsed.resumeData || null,
      });
      return;
    }
    
    // No saved profile — auto-fill from registration data
    const registeredName = localStorage.getItem("registeredName");
    const registeredPhone = localStorage.getItem("registeredPhone");
    
    if (loggedInEmail) {
      setProfile(prev => ({
        ...prev,
        fullName: registeredName || "",
        email: loggedInEmail,
        phone: registeredPhone || "",
      }));
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("userType");
    window.location.href = "/login";
  };

  const handleSave = async () => {
    let updatedProfile = { ...profile };

    // Validation warnings for common mistakes
    const warnings = [];
    
    // Check for very short job titles (possible typo like "SMI" instead of "SMIT")
    if (updatedProfile.currentTitle && updatedProfile.currentTitle.length < 4) {
      warnings.push("⚠️ Job title seems unusually short - please verify it's complete");
    }
    
    // Check for suspiciously large experience numbers
    if (updatedProfile.yearsOfExperience) {
      const expNum = parseFloat(updatedProfile.yearsOfExperience);
      if (!isNaN(expNum) && expNum > 50) {
        warnings.push("⚠️ Experience seems unusually high - please verify");
      }
    }
    
    // Check if experience contains "month" but also has large numbers
    if (updatedProfile.yearsOfExperience && updatedProfile.yearsOfExperience.toLowerCase().includes('month')) {
      const numbers = updatedProfile.yearsOfExperience.match(/\d+/g);
      if (numbers && parseInt(numbers[0]) > 12) {
        warnings.push("⚠️ Check experience - did you mean months instead of years?");
      }
    }
    
    // Show warnings if any
    if (warnings.length > 0) {
      const confirmSave = confirm(
        "Data Quality Warning:\n\n" + 
        warnings.join("\n") + 
        "\n\nThis data will be used by AI analysis. Continue saving?"
      );
      if (!confirmSave) return;
    }

    // Handle resume upload with PDF text extraction
    if (resumeFile) {
      try {
        const base64Resume = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(resumeFile);
        });

        // Extract text from PDF for AI analysis
        let extractedText = '';
        if (resumeFile.type === 'application/pdf') {
          console.log('📄 Attempting to extract text from PDF...');
          extractedText = await extractTextFromPDF(resumeFile);
          
          if (extractedText && extractedText.length > 0) {
            console.log(`✅ Successfully extracted ${extractedText.length} characters from resume`);
          } else {
            console.warn('⚠️ No text extracted from PDF - might be scanned/image-based');
          }
        }

        updatedProfile.resumeData = {
          name: resumeFile.name,
          type: resumeFile.type,
          size: resumeFile.size,
          data: base64Resume,
          extractedText: extractedText,
          uploadedDate: new Date().toISOString(),
        };
        updatedProfile.resume = resumeFile.name;
        
        console.log('✅ Resume uploaded successfully:', resumeFile.name);
        console.log('📊 Extracted text length:', extractedText.length, 'characters');
      } catch (error) {
        console.error('❌ Error uploading resume:', error);
        alert("Error uploading resume. Please try again.");
        return;
      }
    }

    // Handle profile picture upload
    // if (profilePictureFile) {
    //   try {
    //     const base64Picture = await new Promise<string>((resolve, reject) => {
    //       const reader = new FileReader();
    //       reader.onload = () => resolve(reader.result as string);
    //       reader.onerror = reject;
    //       reader.readAsDataURL(profilePictureFile);
    //     });

    //     updatedProfile.profilePicture = base64Picture;
    //   } catch (error) {
    //     alert("Error uploading profile picture. Please try again.");
    //     return;
    //   }
    // }
    if (profilePictureFile) {
      try {
        const token = localStorage.getItem("token");
        const formData = new FormData();
        formData.append('photo', profilePictureFile);

        const photoRes = await fetch('http://localhost:3001/api/upload/photo', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        });

        if (photoRes.ok) {
          const photoData = await photoRes.json();
          updatedProfile.profilePicture = photoData.url;
          console.log('✅ Photo uploaded to backend:', photoData.url);
        } else {
          // fallback to base64
          const base64Picture = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(profilePictureFile);
          });
          updatedProfile.profilePicture = base64Picture;
        }
      } catch (error) {
        alert("Error uploading profile picture. Please try again.");
        return;
      }
    }

    // Save to localStorage
    // localStorage.setItem("userProfile", JSON.stringify(updatedProfile));
//     const emailKey = updatedProfile.email || localStorage.getItem("registeredEmail") || "default";
// localStorage.setItem(`userProfile_${emailKey}`, JSON.stringify(updatedProfile));
// localStorage.setItem("userProfile", JSON.stringify(updatedProfile)); // keep for backwards compat
//     setProfile(updatedProfile);
//     setResumeFile(null);
//     setProfilePictureFile(null);
    const emailKey = updatedProfile.email || localStorage.getItem("registeredEmail") || "default";
localStorage.setItem(`userProfile_${emailKey}`, JSON.stringify(updatedProfile));
localStorage.setItem("userProfile", JSON.stringify(updatedProfile));
localStorage.setItem("registeredEmail", updatedProfile.email || "");
localStorage.setItem("registeredName", updatedProfile.fullName || "");
localStorage.setItem("registeredPhone", updatedProfile.phone || "");

// Save to database
const token = localStorage.getItem("token");
if (token && token !== "admin-token-bypass") {
  try {
    const dbRes = await fetch("http://localhost:3001/api/auth/candidate/profile", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      // body: JSON.stringify({
      //   fullName: updatedProfile.fullName,
      //   phone: updatedProfile.phone || null,
      //   linkedinUrl: updatedProfile.linkedinUrl || null,
      // }),
      body: JSON.stringify({
        fullName: updatedProfile.fullName,
        phone: updatedProfile.phone || null,
        linkedinUrl: updatedProfile.linkedinUrl || null,
        skills: updatedProfile.skills || [],
      }),
    });
    if (dbRes.ok) {
      console.log("✅ Profile saved to database");
    } else {
      console.error("❌ Database save failed:", await dbRes.text());
    }
  } catch (err) {
    console.error("❌ Failed to save to database:", err);
  }
}

setProfile(updatedProfile);
setResumeFile(null);
setProfilePictureFile(null);
    // Show success message
    let successMsg = "Profile saved successfully!";
    if (updatedProfile.resumeData) {
      const hasExtractedText = updatedProfile.resumeData.extractedText && updatedProfile.resumeData.extractedText.length > 0;
      
      successMsg += `\n\n✅ Resume uploaded: ${updatedProfile.resumeData.name}`;
      
      if (hasExtractedText) {
        successMsg += `\n📝 Text extracted: ${updatedProfile.resumeData.extractedText.length} characters`;
        successMsg += `\n\n💡 AI will analyze your resume content including projects, experience, and technical skills!`;
      } else {
        successMsg += `\n⚠️ Could not extract text from PDF`;
        successMsg += `\n\n💡 AI will use your profile data and cover letter for analysis.`;
      }
    }
    alert(successMsg);
  };

  const handleResumeUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert("File size exceeds 5MB limit");
        return;
      }
      setResumeFile(file);
    }
  };

  const handleProfilePictureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("File size exceeds 2MB limit");
        return;
      }
      setProfilePictureFile(file);
    }
  };

  const handleDownloadResume = () => {
    if (profile.resumeData && profile.resumeData.data) {
      const link = document.createElement('a');
      link.href = profile.resumeData.data;
      link.download = profile.resumeData.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  // const addSkill = () => {
  //   const skill = prompt("Enter a skill:");
  //   if (skill && skill.trim()) {
  //     setProfile({ ...profile, skills: [...profile.skills, skill.trim()] });
  //   }
  // };
  // const addSkill = () => {
  //   const skill = prompt("Enter a skill:");
  //   if (skill && skill.trim()) {
  //     const trimmed = skill.trim();
  //     if (profile.skills.map(s => s.toLowerCase()).includes(trimmed.toLowerCase())) {
  //       alert(`"${trimmed}" is already added!`);
  //       return;
  //     }
  //     setProfile({ ...profile, skills: [...profile.skills, trimmed] });
  //   }
  // };
const addSkill = () => {
    if (newSkill.trim()) {
      const trimmed = newSkill.trim();
      if (profile.skills.map(s => s.toLowerCase()).includes(trimmed.toLowerCase())) {
        alert(`"${trimmed}" is already added!`);
        return;
      }
      setProfile({ ...profile, skills: [...profile.skills, trimmed] });
      setNewSkill("");
      setShowSkillInput(false);
    }
  };
  const removeSkill = (skillToRemove: string) => {
    setProfile({ ...profile, skills: profile.skills.filter(s => s !== skillToRemove) });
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
            <Link href="/applicant/applications" className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">
              My Applications
            </Link>
            <Link href="/applicant/profile" className="text-sm font-medium text-gray-900 transition-colors">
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

      <main className="max-w-5xl mx-auto px-6 py-8">
        {/* AI Data Warning Banner */}
        <div className="mb-6 p-4 bg-gradient-to-r from-purple-50 to-blue-50 border-l-4 border-purple-500 rounded-lg animate-fade-in">
          <div className="flex items-start gap-3">
            <Award className="h-5 w-5 text-purple-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-purple-900 mb-1">AI-Powered Analysis Active</h3>
              <p className="text-sm text-purple-800">
                Your profile data is used by AI to analyze your application fit. <strong>Please ensure all information is accurate</strong> - 
                typos or incorrect data (like wrong job titles or experience duration) will affect analysis quality.
              </p>
            </div>
          </div>
        </div>

        {/* Header */}
        <div className="flex items-center justify-between mb-8 animate-fade-in">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">My Profile</h1>
            <p className="text-gray-600">Manage your personal information and resume</p>
          </div>
          {/* <Button onClick={handleSave} className="bg-teal-600 hover:bg-teal-700">
            <Save className="h-4 w-4 mr-2" />
            Save Changes
          </Button> */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              className="border-red-500 text-red-500 hover:bg-red-50"
              onClick={async () => {
                if (confirm("Are you sure you want to delete your account? This cannot be undone.")) {
                  try {
                    const token = localStorage.getItem("token");
                    const res = await fetch("http://localhost:3001/api/auth/candidate/account", {
                      method: "DELETE",
                      headers: { Authorization: `Bearer ${token}` },
                    });
                    if (res.ok) {
                      localStorage.clear();
                      alert("Your account has been deleted.");
                      window.location.href = "/login";
                    }
                  } catch (err) {
                    alert("Failed to delete account. Please try again.");
                  }
                }
              }}
            >
              Delete Account
            </Button>
            <Button onClick={handleSave} className="bg-teal-600 hover:bg-teal-700">
              <Save className="h-4 w-4 mr-2" />
              Save Changes
            </Button>
          </div>
        </div>

        {/* Profile Picture */}
        <Card className="mb-6 animate-scale-in">
          <CardContent className="p-6">
            <div className="flex items-center gap-6">
              {profile.profilePicture || profilePictureFile ? (
                <div className="h-24 w-24 rounded-full overflow-hidden">
                  <img 
                    src={profilePictureFile ? URL.createObjectURL(profilePictureFile) : profile.profilePicture} 
                    alt="Profile" 
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <div className="h-24 w-24 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white text-3xl font-bold">
                  {profile.fullName ? profile.fullName.split(" ").map(n => n[0]).join("") : "?"}
                </div>
              )}
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-gray-900">{profile.fullName || "Your Name"}</h2>
                <p className="text-gray-600">{profile.currentTitle || "Your Title"}</p>
              </div>
              <div>
                <input
                  type="file"
                  id="profile-picture-upload"
                  className="hidden"
                  accept="image/*"
                  onChange={handleProfilePictureUpload}
                />
                <label htmlFor="profile-picture-upload" className="cursor-pointer">
                  <Button type="button" variant="outline" onClick={(e) => {
                    e.preventDefault();
                    document.getElementById('profile-picture-upload')?.click();
                  }}>
                    <Upload className="h-4 w-4 mr-2" />
                    Upload Photo
                  </Button>
                </label>
                {profilePictureFile && (
                  <p className="text-xs text-green-600 mt-1">Selected: {profilePictureFile.name}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Contact Information */}
        <Card className="mb-6 animate-slide-in animate-delay-100">
          <CardHeader className="border-b">
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Contact Information
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Full Name</Label>
                <Input
                  value={profile.fullName}
                  onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                  placeholder="e.g., John Smith"
                />
              </div>
              <div>
                <Label>Email</Label>
                <Input
                  type="email"
                  value={profile.email}
                  onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                  placeholder="e.g., john.smith@example.com"
                />
              </div>
              <div>
                <Label>Phone</Label>
                <Input
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  placeholder="e.g., +1 (555) 123-4567"
                />
              </div>
              {/* <div>
                <Label>Location</Label>
                <Input
                  value={profile.location}
                  onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                  placeholder="e.g., New York, NY"
                />
              </div> */}
              <div>
                <Label>Location</Label>
                <Input
                  value={profile.location}
                  onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                  placeholder="e.g., New York, NY"
                />
              </div>
              <div>
                <Label>LinkedIn URL</Label>
                <Input
                  value={profile.linkedinUrl}
                  onChange={(e) => setProfile({ ...profile, linkedinUrl: e.target.value })}
                  placeholder="e.g., https://linkedin.com/in/yourname"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Professional Information */}
        <Card className="mb-6">
          <CardHeader className="border-b">
            <CardTitle className="flex items-center gap-2">
              <Briefcase className="h-5 w-5" />
              Professional Information
            </CardTitle>
            <p className="text-sm text-purple-600 mt-2 flex items-center gap-1">
              <Award className="h-4 w-4" />
              This information is used by AI for candidate analysis - please ensure accuracy
            </p>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <Label>Current Title</Label>
                <Input
                  value={profile.currentTitle}
                  onChange={(e) => setProfile({ ...profile, currentTitle: e.target.value })}
                  placeholder="e.g., Software Engineer, SMIT Coordinator"
                />
                <p className="text-xs text-gray-500 mt-1">Enter your full, accurate job title</p>
              </div>
              <div>
                <Label>Total Experience</Label>
                <Input
                  value={profile.yearsOfExperience}
                  onChange={(e) => setProfile({ ...profile, yearsOfExperience: e.target.value })}
                  placeholder="e.g., 2 years, 7 months, 3.5 years"
                />
                <p className="text-xs text-gray-500 mt-1">Be specific about your experience duration</p>
              </div>
            </div>
            <div className="mb-4">
              <Label>About Me</Label>
              <textarea
                className="w-full min-h-[100px] px-3 py-2 border rounded-md"
                value={profile.about}
                onChange={(e) => setProfile({ ...profile, about: e.target.value })}
                placeholder="Brief professional summary highlighting your key strengths and experience..."
              />
              <p className="text-xs text-gray-500 mt-1">Used by AI to assess your profile - be detailed and accurate</p>
            </div>
            <div>
              <Label className="mb-2 block">Skills</Label>
              {/* <div className="flex flex-wrap gap-2">
               
                  {profile.skills.map((skill, index) => (
  <Badge key={`${skill}-${index}`} variant="secondary"
                  className="flex items-center gap-1">
                    {skill}
                    <X 
                      className="h-3 w-3 cursor-pointer hover:text-red-600" 
                      onClick={() => removeSkill(skill)}
                    />
                  </Badge>
                ))}
                <Button variant="outline" size="sm" onClick={addSkill}>+ Add Skill</Button>
              </div> */}
              <div className="flex flex-wrap gap-2 items-center">
                {profile.skills.map((skill, index) => (
                  <Badge key={`${skill}-${index}`} variant="secondary" className="flex items-center gap-1">
                    {skill}
                    <X
                      className="h-3 w-3 cursor-pointer hover:text-red-600"
                      onClick={() => removeSkill(skill)}
                    />
                  </Badge>
                ))}
                {showSkillInput ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') addSkill();
                        if (e.key === 'Escape') { setShowSkillInput(false); setNewSkill(""); }
                      }}
                      placeholder="Type skill, press Enter"
                      className="border border-gray-300 rounded-md px-3 py-1 text-sm focus:outline-none focus:border-teal-500 w-48"
                      autoFocus
                    />
                    <button onClick={addSkill} className="text-xs bg-teal-600 text-white px-3 py-1 rounded-md hover:bg-teal-700">Add</button>
                    <button onClick={() => { setShowSkillInput(false); setNewSkill(""); }} className="text-xs text-gray-500 hover:text-gray-700">Cancel</button>
                  </div>
                ) : (
                  <Button variant="outline" size="sm" onClick={() => setShowSkillInput(true)}>+ Add Skill</Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Education */}
        <Card className="mb-6">
          <CardHeader className="border-b">
            <CardTitle className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5" />
              Education
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Degree</Label>
                <Input
                  value={profile.education}
                  onChange={(e) => setProfile({ ...profile, education: e.target.value })}
                  placeholder="e.g., Bachelor of Science in Computer Science"
                />
                <p className="text-xs text-gray-500 mt-1">Full degree name</p>
              </div>
              <div>
                <Label>University</Label>
                <Input
                  value={profile.university}
                  onChange={(e) => setProfile({ ...profile, university: e.target.value })}
                  placeholder="e.g., Massachusetts Institute of Technology"
                />
                <p className="text-xs text-gray-500 mt-1">Full university name</p>
              </div>
              <div>
                <Label>Graduation Year</Label>
                <Input
                  value={profile.graduationYear}
                  onChange={(e) => setProfile({ ...profile, graduationYear: e.target.value })}
                  placeholder="e.g., 2024"
                />
                <p className="text-xs text-gray-500 mt-1">Year only</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Resume */}
        <Card>
          <CardHeader className="border-b">
            <CardTitle className="flex items-center gap-2">
              <Award className="h-5 w-5" />
              Resume & Documents
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-teal-400 transition-colors">
              <Upload className="h-12 w-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-600 mb-2">Upload your resume (PDF, DOC, DOCX)</p>
              <p className="text-sm text-gray-500 mb-4">Maximum file size: 5MB</p>
              <input
                type="file"
                id="resume-upload"
                className="hidden"
                accept=".pdf,.doc,.docx"
                onChange={handleResumeUpload}
              />
              <label htmlFor="resume-upload" className="cursor-pointer">
                <Button type="button" className="bg-teal-600 hover:bg-teal-700" onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('resume-upload')?.click();
                }}>
                  <Upload className="h-4 w-4 mr-2" />
                  {resumeFile ? "Change Resume" : "Upload Resume"}
                </Button>
              </label>
              {resumeFile && (
                <p className="text-sm text-green-600 mt-3">Selected: {resumeFile.name} ({(resumeFile.size / 1024).toFixed(0)} KB)</p>
              )}
            </div>
            
            {(profile.resumeData || profile.resume) && (
              <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 bg-blue-100 rounded flex items-center justify-center">
                      <FileText className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <div className="font-medium">{profile.resume || "Resume"}</div>
                      {profile.resumeData && (
                        <div className="text-sm text-gray-600">
                          Uploaded {new Date(profile.resumeData.uploadedDate).toLocaleDateString()} • {(profile.resumeData.size / 1024).toFixed(0)} KB
                        </div>
                      )}
                    </div>
                  </div>
                  <Button variant="outline" size="sm" onClick={handleDownloadResume} disabled={!profile.resumeData}>
                    Download
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
