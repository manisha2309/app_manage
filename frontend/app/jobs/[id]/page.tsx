"use client";

import { useState } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { MapPin, DollarSign, Briefcase, Clock, CheckCircle2, Upload } from "lucide-react";
import Link from "next/link";

// Mock data
const mockJob = {
  id: "1",
  title: "Senior Full Stack Developer",
  department: "Engineering",
  location: "Remote",
  type: "FULL_TIME",
  shortDescription: "Build scalable web applications using modern tech stack",
  fullDescription: `We are looking for an experienced Full Stack Developer to join our growing engineering team. You will be responsible for designing, developing, and maintaining scalable web applications that serve millions of users.

In this role, you will work closely with product managers, designers, and other engineers to build features that delight our users. You'll have the opportunity to work with cutting-edge technologies and contribute to architectural decisions.

Key Responsibilities:
• Design and implement robust, scalable backend services
• Build responsive and performant frontend applications
• Collaborate with cross-functional teams on feature development
• Participate in code reviews and maintain high code quality standards
• Mentor junior developers and contribute to team growth`,
  requirements: {
    skills: ["React", "Node.js", "TypeScript", "PostgreSQL", "AWS", "Docker"],
    experience: "5+ years of professional software development experience",
    education: "Bachelor's degree in Computer Science or related field",
    preferredQualifications: [
      "Experience with microservices architecture",
      "Strong understanding of system design principles",
      "Open source contributions",
    ],
  },
  ctcRange: "$120k - $160k",
  postedAt: "2 days ago",
};

export default function JobDetailPage() {
  const [isApplyDialogOpen, setIsApplyDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    linkedinUrl: "",
    resume: null as File | null,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Handle form submission
    console.log("Form submitted:", formData);
    alert("Application submitted successfully! Check your email for confirmation.");
    setIsApplyDialogOpen(false);
  };

  return (
    <>
      <Navbar />
      <main className="min-h-screen gradient-mesh py-12">
        <div className="container mx-auto px-4 max-w-5xl">
          {/* Back Button */}
          <Link href="/jobs" className="inline-flex items-center text-sm text-gray-600 hover:text-emerald-600 mb-8 font-medium">
            ← Back to all jobs
          </Link>

          {/* Job Header */}
          <Card className="mb-8 shadow-soft border-2">
            <CardHeader className="pb-8">
              <div className="flex items-center gap-3 mb-4">
                <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 font-medium text-sm px-4 py-1">
                  {mockJob.department}
                </Badge>
                <Badge variant="outline" className="font-medium text-sm px-4 py-1 border-2">
                  {mockJob.type.replace("_", " ")}
                </Badge>
              </div>
              <CardTitle className="text-5xl mb-4 text-gray-900">{mockJob.title}</CardTitle>
              <CardDescription className="text-lg text-gray-600">
                {mockJob.shortDescription}
              </CardDescription>
              
              <div className="flex flex-wrap gap-6 text-sm mt-6 pt-6 border-t">
                <div className="flex items-center gap-2 text-gray-700">
                  <MapPin className="h-5 w-5 text-emerald-600" />
                  <span className="font-medium">{mockJob.location}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-700">
                  <DollarSign className="h-5 w-5 text-emerald-600" />
                  <span className="font-medium">{mockJob.ctcRange}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-700">
                  <Clock className="h-5 w-5 text-emerald-600" />
                  <span className="font-medium">Posted {mockJob.postedAt}</span>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Dialog open={isApplyDialogOpen} onOpenChange={setIsApplyDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="lg" className="w-full md:w-auto px-8 shadow-lg hover:shadow-xl">
                    Apply for this Position
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Apply for {mockJob.title}</DialogTitle>
                    <DialogDescription>
                      Fill out the form below to submit your application. Our AI will analyze your resume and get back to you within 24 hours.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="name">Full Name *</Label>
                        <Input
                          id="name"
                          required
                          placeholder="John Doe"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="email">Email *</Label>
                        <Input
                          id="email"
                          type="email"
                          required
                          placeholder="john@example.com"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="phone">Phone Number *</Label>
                        <Input
                          id="phone"
                          required
                          placeholder="+1 (555) 000-0000"
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="linkedin">LinkedIn URL</Label>
                        <Input
                          id="linkedin"
                          placeholder="https://linkedin.com/in/johndoe"
                          value={formData.linkedinUrl}
                          onChange={(e) => setFormData({ ...formData, linkedinUrl: e.target.value })}
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="resume">Resume / CV *</Label>
                      <div className="mt-2">
                        <label
                          htmlFor="resume-upload"
                          className="flex items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-slate-50"
                        >
                          <div className="text-center">
                            <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                            <p className="text-sm text-muted-foreground">
                              {formData.resume ? formData.resume.name : "Click to upload PDF (Max 10MB)"}
                            </p>
                          </div>
                          <input
                            id="resume-upload"
                            type="file"
                            className="hidden"
                            accept=".pdf"
                            required
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) setFormData({ ...formData, resume: file });
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <p className="text-sm text-blue-800">
                        <CheckCircle2 className="h-4 w-4 inline mr-2" />
                        Our AI will analyze your resume and match your skills with the job requirements. You'll receive feedback within 24 hours.
                      </p>
                    </div>

                    <div className="flex gap-3">
                      <Button type="submit" className="flex-1">
                        Submit Application
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsApplyDialogOpen(false)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>

          {/* Job Details */}
          <Card className="mb-8 shadow-soft border-2">
            <CardHeader>
              <CardTitle className="text-2xl">About the Role</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose prose-slate max-w-none">
                <p className="whitespace-pre-line text-gray-700 leading-relaxed text-base">
                  {mockJob.fullDescription}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Requirements */}
          <Card className="mb-8 shadow-soft border-2">
            <CardHeader>
              <CardTitle className="text-2xl">Requirements & Qualifications</CardTitle>
            </CardHeader>
            <CardContent className="space-y-8">
              <div>
                <h3 className="font-semibold text-lg mb-4 text-gray-900">Required Skills</h3>
                <div className="flex flex-wrap gap-3">
                  {mockJob.requirements.skills.map((skill) => (
                    <Badge key={skill} variant="secondary" className="bg-emerald-100 text-emerald-700 px-4 py-2 text-sm font-medium">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>

              <Separator />

              <div>
                <h3 className="font-semibold text-lg mb-3 text-gray-900">Experience</h3>
                <p className="text-gray-700 text-base">{mockJob.requirements.experience}</p>
              </div>

              <Separator />

              <div>
                <h3 className="font-semibold text-lg mb-3 text-gray-900">Education</h3>
                <p className="text-gray-700 text-base">{mockJob.requirements.education}</p>
              </div>

              {mockJob.requirements.preferredQualifications && (
                <>
                  <Separator />
                  <div>
                    <h3 className="font-semibold text-lg mb-4 text-gray-900">Preferred Qualifications</h3>
                    <ul className="space-y-3">
                      {mockJob.requirements.preferredQualifications.map((qual, idx) => (
                        <li key={idx} className="flex items-start gap-3">
                          <CheckCircle2 className="h-6 w-6 text-emerald-600 flex-shrink-0 mt-0.5" />
                          <span className="text-gray-700 text-base">{qual}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Apply CTA */}
          <Card className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white border-0 shadow-xl">
            <CardContent className="p-12 text-center">
              <h3 className="text-3xl font-bold mb-4">Ready to Apply?</h3>
              <p className="mb-8 text-emerald-50 text-lg">
                Join our team and make a real impact in forest conservation. 
                The application takes less than 5 minutes.
              </p>
              <Dialog open={isApplyDialogOpen} onOpenChange={setIsApplyDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="lg" variant="secondary" className="shadow-lg hover:shadow-xl px-8">
                    Apply Now
                  </Button>
                </DialogTrigger>
              </Dialog>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </>
  );
}
