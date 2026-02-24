"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Navbar } from "@/components/layout/Navbar";
import { Plus, Mail, Gift, TrendingUp, CheckCircle, Clock, User } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

const getStatusColor = (status: string) => {
  switch (status) {
    case "Hired":
      return "bg-green-100 text-green-700";
    case "Interview":
      return "bg-blue-100 text-blue-700";
    case "Under Review":
      return "bg-yellow-100 text-yellow-700";
    case "Rejected":
      return "bg-red-100 text-red-700";
    default:
      return "bg-gray-100 text-gray-700";
  }
};

export default function ReferralsPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [referrals, setReferrals] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    referrerName: "",
    referrerEmail: "",
    candidateName: "",
    candidateEmail: "",
    candidatePhone: "",
    position: "",
    relationship: "",
  });

  useEffect(() => {
    const savedReferrals = localStorage.getItem("referrals");
    if (savedReferrals) {
      setReferrals(JSON.parse(savedReferrals));
    }
  }, []);

  const handleAddReferral = () => {
    if (!formData.referrerName || !formData.candidateName || !formData.candidateEmail || !formData.position) {
      alert("Please fill in all required fields");
      return;
    }

    const newReferral = {
      id: Date.now(),
      referrerName: formData.referrerName,
      referrerEmail: formData.referrerEmail,
      candidateName: formData.candidateName,
      candidateEmail: formData.candidateEmail,
      candidatePhone: formData.candidatePhone,
      position: formData.position,
      relationship: formData.relationship,
      status: "Under Review",
      date: new Date().toISOString().split("T")[0],
      reward: "$1,000",
    };

    const updatedReferrals = [...referrals, newReferral];
    setReferrals(updatedReferrals);
    localStorage.setItem("referrals", JSON.stringify(updatedReferrals));
    setIsDialogOpen(false);

    // Reset form
    setFormData({
      referrerName: "",
      referrerEmail: "",
      candidateName: "",
      candidateEmail: "",
      candidatePhone: "",
      position: "",
      relationship: "",
    });
  };

  const handleDeleteReferral = (id: number) => {
    if (confirm("Are you sure you want to delete this referral?")) {
      const updatedReferrals = referrals.filter(referral => referral.id !== id);
      setReferrals(updatedReferrals);
      localStorage.setItem("referrals", JSON.stringify(updatedReferrals));
    }
  };

  return (
    <>
      <Navbar />
      <main className="bg-gray-50 min-h-screen p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-semibold text-gray-900">Employee Referrals</h1>
              <p className="text-gray-600 mt-1">Track and manage employee referrals</p>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Referral
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl bg-white text-gray-900">
                <DialogHeader>
                  <DialogTitle className="text-gray-900">Add New Referral</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 mt-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-gray-900">Referrer Name *</Label>
                      <Input 
                        placeholder="Employee making referral" 
                        value={formData.referrerName}
                        onChange={(e) => setFormData({ ...formData, referrerName: e.target.value })}
                        className="bg-white text-gray-900"
                      />
                    </div>
                    <div>
                      <Label className="text-gray-900">Referrer Email *</Label>
                      <Input 
                        type="email" 
                        placeholder="employee@company.com" 
                        value={formData.referrerEmail}
                        onChange={(e) => setFormData({ ...formData, referrerEmail: e.target.value })}
                        className="bg-white text-gray-900"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-gray-900">Candidate Name *</Label>
                      <Input 
                        placeholder="Referred candidate name" 
                        value={formData.candidateName}
                        onChange={(e) => setFormData({ ...formData, candidateName: e.target.value })}
                        className="bg-white text-gray-900"
                      />
                    </div>
                    <div>
                      <Label className="text-gray-900">Candidate Email *</Label>
                      <Input 
                        type="email" 
                        placeholder="candidate@email.com" 
                        value={formData.candidateEmail}
                        onChange={(e) => setFormData({ ...formData, candidateEmail: e.target.value })}
                        className="bg-white text-gray-900"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-gray-900">Candidate Phone</Label>
                      <Input 
                        type="tel" 
                        placeholder="+1 (555) 000-0000" 
                        value={formData.candidatePhone}
                        onChange={(e) => setFormData({ ...formData, candidatePhone: e.target.value })}
                        className="bg-white text-gray-900"
                      />
                    </div>
                    <div>
                      <Label className="text-gray-900">Position *</Label>
                      <Input 
                        placeholder="Job position" 
                        value={formData.position}
                        onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                        className="bg-white text-gray-900"
                      />
                    </div>
                  </div>
                  <div>
                    <Label className="text-gray-900">Relationship to Candidate</Label>
                    <Input 
                      placeholder="e.g., Former colleague, Friend, Family" 
                      value={formData.relationship}
                      onChange={(e) => setFormData({ ...formData, relationship: e.target.value })}
                      className="bg-white text-gray-900"
                    />
                  </div>
                  <div className="flex justify-end gap-3 pt-4">
                    <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleAddReferral} className="bg-teal-600 hover:bg-teal-700">Submit Referral</Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm text-gray-600">Total Referrals</div>
                  <Gift className="h-5 w-5 text-blue-500" />
                </div>
                <div className="text-3xl font-bold">{referrals.length}</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm text-gray-600">Hired</div>
                  <CheckCircle className="h-5 w-5 text-green-500" />
                </div>
                <div className="text-3xl font-bold text-green-600">
                  {referrals.filter(r => r.status === "Hired").length}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm text-gray-600">In Progress</div>
                  <Clock className="h-5 w-5 text-yellow-500" />
                </div>
                <div className="text-3xl font-bold text-blue-600">
                  {referrals.filter(r => r.status === "Interview" || r.status === "Under Review").length}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Referrals Table */}
          <Card className="shadow-sm">
            <CardHeader className="border-b bg-white">
              <CardTitle className="text-lg font-semibold">All Referrals</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-600">Referrer</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-600">Candidate</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-600">Position</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-600">Status</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-600">Submitted</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-600">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y">
                    {referrals.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                          <div className="flex flex-col items-center">
                            <User className="h-12 w-12 text-gray-300 mb-3" />
                            <p className="text-lg font-medium mb-1">No referrals yet</p>
                            <p className="text-sm">Add your first referral to get started</p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      referrals.map((referral) => (
                        <tr key={referral.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4">
                            <div className="font-medium text-gray-900">{referral.referrerName}</div>
                            <div className="text-sm text-gray-500 flex items-center">
                              <Mail className="h-3 w-3 mr-1" />
                              {referral.referrerEmail}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="font-medium text-gray-900">{referral.candidateName}</div>
                            <div className="text-sm text-gray-500 flex items-center">
                              <Mail className="h-3 w-3 mr-1" />
                              {referral.candidateEmail}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm text-blue-600">{referral.position}</td>
                          <td className="px-6 py-4">
                            <Badge className={getStatusColor(referral.status)}>
                              {referral.status}
                            </Badge>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600">
                            {new Date(referral.date).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4">
                            <Button variant="ghost" size="sm" onClick={() => handleDeleteReferral(referral.id)}>
                              Delete
                            </Button>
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
    </>
  );
}
