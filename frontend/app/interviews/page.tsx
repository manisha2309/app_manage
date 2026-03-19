"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Navbar } from "@/components/layout/Navbar";
import { Calendar, Clock, MapPin, Video, Plus, Edit, Trash2, CheckCircle, User } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

const getStatusColor = (status: string) => {
  switch (status) {
    case "Scheduled":
      return "bg-blue-100 text-blue-700";
    case "Completed":
      return "bg-green-100 text-green-700";
    case "Cancelled":
      return "bg-red-100 text-red-700";
    case "Rescheduled":
      return "bg-yellow-100 text-yellow-700";
    default:
      return "bg-gray-100 text-gray-700";
  }
};

export default function InterviewsPage() {
  const [isScheduleDialogOpen, setIsScheduleDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingInterview, setEditingInterview] = useState<any>(null);
  const [interviews, setInterviews] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    candidate: "",
    position: "",
    interviewType: "Technical Round",
    date: "",
    time: "",
    duration: "60",
    interviewer: "",
    location: "",
  });
  const [editFormData, setEditFormData] = useState({
    candidate: "",
    position: "",
    interviewType: "Technical Round",
    date: "",
    time: "",
    duration: "60",
    interviewer: "",
    location: "",
  });

  // useEffect(() => {
  //   const savedInterviews = localStorage.getItem("interviews");
  //   if (savedInterviews) {
  //     setInterviews(JSON.parse(savedInterviews));
  //   }
  // }, []);
  useEffect(() => {
  (async () => {
    try {
      const apiInterviews = await api.interviews.getAll();
      // const formatted = apiInterviews.map((interview: any) => ({
      //   id: interview.id,
      //   candidateName: interview.application?.applicant?.name || '',
      //   position: interview.application?.job?.title || '',
      //   interviewType: 'Technical Round',
      //   date: interview.scheduledAt ? new Date(interview.scheduledAt).toISOString().split('T')[0] : '',
      //   time: interview.scheduledAt ? new Date(interview.scheduledAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '',
      //   duration: '60',
      //   // interviewer: interview.interviewer?.name || '',
      //   interviewer: interview.interviewer?.name || interview.suggestedQuestions?.interviewer || '',
      //   location: interview.meetingLink || 'Virtual',
      //   status: interview.status === 'SCHEDULED' ? 'Scheduled' :
      //           interview.status === 'COMPLETED' ? 'Completed' :
      //           interview.status === 'CANCELLED' ? 'Cancelled' : 'Scheduled',
      //   applicationId: interview.applicationId,
      // }));
      const formatted = apiInterviews.map((interview: any) => ({
  id: interview.id,
  candidateName: interview.application?.applicant?.name || '',
  position: interview.application?.job?.title || '',
  interviewType: 'Technical Round',
  date: interview.scheduledAt ? new Date(interview.scheduledAt).toISOString().split('T')[0] : '',
  time: interview.scheduledAt ? new Date(interview.scheduledAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '',
  duration: '60',
  interviewer: interview.interviewer?.name || interview.suggestedQuestions?.interviewer || '',
  location: interview.meetingLink || 'Virtual',
  status: interview.status === 'SCHEDULED' ? 'Scheduled' :
          interview.status === 'COMPLETED' ? 'Completed' :
          interview.status === 'CANCELLED' ? 'Cancelled' : 'Scheduled',
  applicationId: interview.applicationId,
}));
      setInterviews(formatted);
    } catch (err) {
      console.error('Failed to load interviews from API:', err);
      const savedInterviews = localStorage.getItem("interviews");
      if (savedInterviews) setInterviews(JSON.parse(savedInterviews));
    }
  })();
}, []);

  // const handleScheduleInterview = () => {
  //   if (!formData.candidate || !formData.position || !formData.date || !formData.time) {
  //     alert("Please fill in all required fields");
  //     return;
  //   }

  //   const newInterview = {
  //     id: Date.now(),
  //     candidateName: formData.candidate,
  //     position: formData.position,
  //     interviewType: formData.interviewType,
  //     date: formData.date,
  //     time: formData.time,
  //     duration: formData.duration,
  //     interviewer: formData.interviewer,
  //     location: formData.location || "Virtual",
  //     status: "Scheduled",
  //   };

  //   const updatedInterviews = [...interviews, newInterview];
  //   setInterviews(updatedInterviews);
  //   localStorage.setItem("interviews", JSON.stringify(updatedInterviews));
  //   setIsScheduleDialogOpen(false);

  //   // Reset form
  //   setFormData({
  //     candidate: "",
  //     position: "",
  //     interviewType: "Technical Round",
  //     date: "",
  //     time: "",
  //     duration: "60",
  //     interviewer: "",
  //     location: "",
  //   });
  // };
const handleScheduleInterview = async () => {
    if (!formData.candidate || !formData.position || !formData.date || !formData.time) {
      alert("Please fill in all required fields");
      return;
    }

    try {
      // Find application ID from candidates
      const applications = await api.applications.getAll();
      const matchingApp = applications.find((app: any) =>
        app.applicant?.name?.toLowerCase() === formData.candidate.toLowerCase()
      );

      if (!matchingApp) {
        alert("Candidate not found in database. Please check the name.");
        return;
      }

      const scheduledAt = new Date(`${formData.date}T${formData.time}`).toISOString();

      // await api.interviews.create({
      //   applicationId: matchingApp.id,
      //   scheduledAt,
      //   meetingLink: formData.location || 'Virtual',
      //   interviewerId: matchingApp.id, // placeholder
      //   status: 'SCHEDULED',
      // });
      await api.interviews.create({
  applicationId: matchingApp.id,
  scheduledAt,
  meetingLink: formData.location || 'Virtual',
  interviewerId: matchingApp.id,
  status: 'SCHEDULED',
  suggestedQuestions: { interviewer: formData.interviewer },
});

      // Reload interviews
      const apiInterviews = await api.interviews.getAll();
      const formatted = apiInterviews.map((interview: any) => ({
        id: interview.id,
        candidateName: interview.application?.applicant?.name || '',
        position: interview.application?.job?.title || '',
        interviewType: formData.interviewType,
        date: interview.scheduledAt ? new Date(interview.scheduledAt).toISOString().split('T')[0] : '',
        time: interview.scheduledAt ? new Date(interview.scheduledAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '',
        duration: formData.duration,
        interviewer: formData.interviewer,
        location: interview.meetingLink || 'Virtual',
        status: 'Scheduled',
        applicationId: interview.applicationId,
      }));
      setInterviews(formatted);
      setIsScheduleDialogOpen(false);

      setFormData({
        candidate: "",
        position: "",
        interviewType: "Technical Round",
        date: "",
        time: "",
        duration: "60",
        interviewer: "",
        location: "",
      });

      alert("Interview scheduled successfully!");

    } catch (err) {
      console.error('Failed to schedule interview:', err);
      alert("Failed to schedule interview. Please try again.");
    }
  };
  // const handleDeleteInterview = (id: number) => {
  //   if (confirm("Are you sure you want to delete this interview?")) {
  //     const updatedInterviews = interviews.filter(interview => interview.id !== id);
  //     setInterviews(updatedInterviews);
  //     localStorage.setItem("interviews", JSON.stringify(updatedInterviews));
  //   }
  // };
  const handleDeleteInterview = async (id: any) => {
    if (confirm("Are you sure you want to delete this interview?")) {
      try {
        await api.interviews.delete(id);
        const updatedInterviews = interviews.filter(interview => interview.id !== id);
        setInterviews(updatedInterviews);
      } catch (err) {
        console.error('Failed to delete interview:', err);
      }
    }
  };

  // const handleMarkComplete = (id: number) => {
  //   const updatedInterviews = interviews.map(interview => 
  //     interview.id === id ? { ...interview, status: "Completed" } : interview
  //   );
  //   setInterviews(updatedInterviews);
  //   localStorage.setItem("interviews", JSON.stringify(updatedInterviews));
  // };
  const handleMarkComplete = async (id: any) => {
    try {
      await api.interviews.update(id, { status: 'COMPLETED' });
      const updatedInterviews = interviews.map(interview =>
        interview.id === id ? { ...interview, status: "Completed" } : interview
      );
      setInterviews(updatedInterviews);
    } catch (err) {
      console.error('Failed to update interview:', err);
    }
  };

  const handleEditClick = (interview: any) => {
    setEditingInterview(interview);
    setEditFormData({
      candidate: interview.candidateName,
      position: interview.position,
      interviewType: interview.interviewType,
      date: interview.date,
      time: interview.time,
      duration: interview.duration,
      interviewer: interview.interviewer,
      location: interview.location,
    });
    setIsEditDialogOpen(true);
  };

  const handleUpdateInterview = () => {
    if (!editFormData.candidate || !editFormData.position || !editFormData.date || !editFormData.time) {
      alert("Please fill in all required fields");
      return;
    }

    const updatedInterviews = interviews.map(interview => 
      interview.id === editingInterview.id
        ? {
            ...interview,
            candidateName: editFormData.candidate,
            position: editFormData.position,
            interviewType: editFormData.interviewType,
            date: editFormData.date,
            time: editFormData.time,
            duration: editFormData.duration,
            interviewer: editFormData.interviewer,
            location: editFormData.location,
          }
        : interview
    );
    setInterviews(updatedInterviews);
    localStorage.setItem("interviews", JSON.stringify(updatedInterviews));
    setIsEditDialogOpen(false);
    setEditingInterview(null);
  };

  return (
    <>
      <Navbar />
      <main className="bg-gray-50 min-h-screen p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-semibold text-gray-900">Interviews</h1>
              <p className="text-gray-600 mt-1">Schedule and manage candidate interviews</p>
            </div>
            <Dialog open={isScheduleDialogOpen} onOpenChange={setIsScheduleDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Schedule Interview
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl bg-white text-gray-900">
                <DialogHeader>
                  <DialogTitle className="text-gray-900">Schedule New Interview</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 mt-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="candidate" className="text-gray-900">Candidate Name *</Label>
                      <Input
                        id="candidate"
                        value={formData.candidate}
                        onChange={(e) => setFormData({ ...formData, candidate: e.target.value })}
                        placeholder="Select candidate"
                        className="bg-white text-gray-900"
                      />
                    </div>
                    <div>
                      <Label htmlFor="position" className="text-gray-900">Position *</Label>
                      <Input
                        id="position"
                        value={formData.position}
                        onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                        className="bg-white text-gray-900"
                        placeholder="Job position"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="interviewType" className="text-gray-900">Interview Type *</Label>
                    <select
                      id="interviewType"
                      className="w-full h-10 px-3 border rounded-md bg-white text-gray-900"
                      value={formData.interviewType}
                      onChange={(e) => setFormData({ ...formData, interviewType: e.target.value })}
                    >
                      <option value="Technical Round">Technical Round</option>
                      <option value="Behavioral Round">Behavioral Round</option>
                      <option value="HR Round">HR Round</option>
                      <option value="Portfolio Review">Portfolio Review</option>
                      <option value="Final Round">Final Round</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="date" className="text-gray-900">Date *</Label>
                      <Input
                        id="date"
                        type="date"
                        value={formData.date}
                        onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                        className="bg-white text-gray-900"
                      />
                    </div>
                    <div>
                      <Label htmlFor="time" className="text-gray-900">Time *</Label>
                      <Input
                        id="time"
                        type="time"
                        value={formData.time}
                        onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                        className="bg-white text-gray-900"
                      />
                    </div>
                    <div>
                      <Label htmlFor="duration" className="text-gray-900">Duration (min) *</Label>
                      <Input
                        id="duration"
                        type="number"
                        value={formData.duration}
                        onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                        placeholder="60"
                        className="bg-white text-gray-900"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="interviewer" className="text-gray-900">Interviewer *</Label>
                    <Input
                      id="interviewer"
                      value={formData.interviewer}
                      onChange={(e) => setFormData({ ...formData, interviewer: e.target.value })}
                      placeholder="Select interviewer"
                      className="bg-white text-gray-900"
                    />
                  </div>

                  <div>
                    <Label htmlFor="location" className="text-gray-900">Location/Meeting Link *</Label>
                    <Input
                      id="location"
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      placeholder="Zoom link, office room, etc."
                      className="bg-white text-gray-900"
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-4">
                    <Button variant="outline" onClick={() => setIsScheduleDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleScheduleInterview}>Schedule Interview</Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <Card>
              <CardContent className="p-6">
                <div className="text-sm text-gray-600 mb-1">Today's Interviews</div>
                <div className="text-3xl font-bold">
                  {interviews.filter(i => i.date === new Date().toISOString().split("T")[0]).length}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="text-sm text-gray-600 mb-1">Total Scheduled</div>
                <div className="text-3xl font-bold">{interviews.length}</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="text-sm text-gray-600 mb-1">Completed</div>
                <div className="text-3xl font-bold text-green-600">
                  {interviews.filter(i => i.status === "Completed").length}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="text-sm text-gray-600 mb-1">Pending</div>
                <div className="text-3xl font-bold text-blue-600">
                  {interviews.filter(i => i.status === "Scheduled").length}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Interview List */}
          <Card className="shadow-sm">
            <CardHeader className="border-b bg-white">
              <CardTitle className="text-lg font-semibold">Scheduled Interviews</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y">
                {interviews.length === 0 ? (
                  <div className="p-12 text-center text-gray-500">
                    <User className="h-16 w-16 mx-auto text-gray-300 mb-4" />
                    <p className="text-lg font-medium mb-1">No interviews scheduled</p>
                    <p className="text-sm">Schedule your first interview to get started</p>
                  </div>
                ) : (
                  interviews.map((interview) => (
                    <div key={interview.id} className="p-6 hover:bg-gray-50">
                      <div className="flex items-start justify-between">
                        <div className="flex gap-4 flex-1">
                          <div className="h-12 w-12 bg-linear-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white font-bold shrink-0">
                            {interview.candidateName.split(" ").map((n: string) => n[0]).join("")}
                          </div>

                          <div className="flex-1">
                            <div className="flex items-start justify-between mb-2">
                              <div>
                                <h3 className="text-lg font-semibold text-gray-900">
                                  {interview.candidateName}
                                </h3>
                                <p className="text-sm text-gray-600">{interview.position}</p>
                              </div>
                              <Badge className={getStatusColor(interview.status)}>
                                {interview.status}
                              </Badge>
                            </div>

                            <div className="grid grid-cols-2 gap-3 mb-3">
                              <div className="flex items-center text-sm text-gray-600">
                                <Calendar className="h-4 w-4 mr-2 text-gray-400" />
                              {new Date(interview.date).toLocaleDateString("en-US", {
                                weekday: "short",
                                month: "short",
                                day: "numeric",
                              })}
                            </div>
                            <div className="flex items-center text-sm text-gray-600">
                              <Clock className="h-4 w-4 mr-2 text-gray-400" />
                              {interview.time} ({interview.duration} min)
                            </div>
                            <div className="flex items-center text-sm text-gray-600">
                              <Video className="h-4 w-4 mr-2 text-gray-400" />
                              {interview.location}
                            </div>
                            <div className="text-sm text-gray-600">
                              Interviewer: <span className="font-medium">{interview.interviewer}</span>
                            </div>
                          </div>

                          <Badge variant="outline" className="text-xs">
                            {interview.interviewType}
                          </Badge>
                        </div>
                      </div>

                      <div className="flex gap-2 ml-4">
                        {interview.status === "Scheduled" && (
                          <Button size="sm" variant="outline" onClick={() => handleMarkComplete(interview.id)}>
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Mark Complete
                          </Button>
                        )}
                        <Button size="sm" variant="ghost" onClick={() => handleEditClick(interview)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => handleDeleteInterview(interview.id)}>
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </div>
                  </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Edit Interview Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl bg-white text-gray-900">
          <DialogHeader>
            <DialogTitle className="text-gray-900">Edit Interview</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label htmlFor="edit-candidate" className="text-gray-900">Candidate Name *</Label>
              <Input
                id="edit-candidate"
                value={editFormData.candidate}
                onChange={(e) => setEditFormData({ ...editFormData, candidate: e.target.value })}
                placeholder="Candidate name"
                className="bg-white text-gray-900"
              />
            </div>

            <div>
              <Label htmlFor="edit-position" className="text-gray-900">Position *</Label>
              <Input
                id="edit-position"
                value={editFormData.position}
                onChange={(e) => setEditFormData({ ...editFormData, position: e.target.value })}
                placeholder="Position"
                className="bg-white text-gray-900"
              />
            </div>

            <div>
              <Label htmlFor="edit-interviewType" className="text-gray-900">Interview Type</Label>
              <Input
                id="edit-interviewType"
                value={editFormData.interviewType}
                onChange={(e) => setEditFormData({ ...editFormData, interviewType: e.target.value })}
                placeholder="Technical Round, HR Round, etc."
                className="bg-white text-gray-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-date" className="text-gray-900">Date *</Label>
                <Input
                  id="edit-date"
                  type="date"
                  value={editFormData.date}
                  onChange={(e) => setEditFormData({ ...editFormData, date: e.target.value })}
                  className="bg-white text-gray-900"
                />
              </div>
              <div>
                <Label htmlFor="edit-time" className="text-gray-900">Time *</Label>
                <Input
                  id="edit-time"
                  type="time"
                  value={editFormData.time}
                  onChange={(e) => setEditFormData({ ...editFormData, time: e.target.value })}
                  className="bg-white text-gray-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-duration" className="text-gray-900">Duration (minutes)</Label>
                <Input
                  id="edit-duration"
                  value={editFormData.duration}
                  onChange={(e) => setEditFormData({ ...editFormData, duration: e.target.value })}
                  placeholder="60"
                  className="bg-white text-gray-900"
                />
              </div>
              <div>
                <Label htmlFor="edit-interviewer" className="text-gray-900">Interviewer</Label>
                <Input
                  id="edit-interviewer"
                  value={editFormData.interviewer}
                  onChange={(e) => setEditFormData({ ...editFormData, interviewer: e.target.value })}
                  placeholder="Interviewer name"
                  className="bg-white text-gray-900"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="edit-location" className="text-gray-900">Location/Meeting Link *</Label>
              <Input
                id="edit-location"
                value={editFormData.location}
                onChange={(e) => setEditFormData({ ...editFormData, location: e.target.value })}
                placeholder="Zoom link, office room, etc."
                className="bg-white text-gray-900"
              />
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleUpdateInterview}>Update Interview</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
