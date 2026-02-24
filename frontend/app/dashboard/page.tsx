"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Briefcase, Users, CheckCircle, Clock, TrendingUp, AlertCircle } from "lucide-react";

export default function DashboardPage() {
  const stats = [
    {
      title: "Active Job Postings",
      value: "12",
      change: "+2 this week",
      icon: Briefcase,
      color: "text-emerald-600",
      bgColor: "bg-emerald-100",
    },
    {
      title: "Total Applications",
      value: "248",
      change: "+34 this week",
      icon: Users,
      color: "text-blue-600",
      bgColor: "bg-blue-100",
    },
    {
      title: "Interviews Scheduled",
      value: "18",
      change: "+5 upcoming",
      icon: Clock,
      color: "text-purple-600",
      bgColor: "bg-purple-100",
    },
    {
      title: "Hired This Month",
      value: "7",
      change: "+2 vs last month",
      icon: CheckCircle,
      color: "text-teal-600",
      bgColor: "bg-teal-100",
    },
  ];

  const recentApplications = [
    {
      id: "1",
      name: "Sarah Johnson",
      position: "Senior Frontend Developer",
      score: 92,
      flag: "GREEN",
      submittedAt: "2 hours ago",
    },
    {
      id: "2",
      name: "Michael Chen",
      position: "Data Scientist",
      score: 78,
      flag: "YELLOW",
      submittedAt: "5 hours ago",
    },
    {
      id: "3",
      name: "Emily Rodriguez",
      position: "Product Designer",
      score: 88,
      flag: "GREEN",
      submittedAt: "1 day ago",
    },
    {
      id: "4",
      name: "David Kim",
      position: "Backend Engineer",
      score: 45,
      flag: "RED",
      submittedAt: "1 day ago",
    },
  ];

  const flagColors = {
    GREEN: "bg-green-100 text-green-800",
    YELLOW: "bg-yellow-100 text-yellow-800",
    RED: "bg-red-100 text-red-800",
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-3 text-gray-900">Dashboard Overview</h1>
        <p className="text-gray-600 text-lg">
          Welcome back! Here's what's happening with your recruitment.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.title} className="border-2 hover:border-emerald-300 transition-all hover:shadow-lg">
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-2 font-medium">{stat.title}</p>
                    <p className="text-4xl font-bold mb-2 text-gray-900">{stat.value}</p>
                    <p className="text-xs text-gray-600 flex items-center gap-1">
                      <TrendingUp className="h-3 w-3 text-emerald-600" />
                      {stat.change}
                    </p>
                  </div>
                  <div className={`h-14 w-14 rounded-xl ${stat.bgColor} flex items-center justify-center shadow-sm`}>
                    <Icon className={`h-7 w-7 ${stat.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Applications */}
        <Card className="border-2 shadow-soft">
          <CardHeader>
            <CardTitle className="text-xl">Recent Applications</CardTitle>
            <CardDescription>Latest candidates who applied</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentApplications.map((app) => (
                <div key={app.id} className="flex items-center justify-between p-4 rounded-xl border-2 hover:border-emerald-300 transition-all">
                  <div className="flex-1">
                    <p className="font-semibold text-gray-900">{app.name}</p>
                    <p className="text-sm text-gray-600">{app.position}</p>
                    <p className="text-xs text-gray-500 mt-1">{app.submittedAt}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-center">
                      <p className="text-3xl font-bold text-emerald-600">{app.score}</p>
                      <p className="text-xs text-gray-600">Score</p>
                    </div>
                    <span className={`px-4 py-2 rounded-lg text-xs font-bold ${flagColors[app.flag as keyof typeof flagColors]}`}>
                      {app.flag}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions & Alerts */}
        <div className="space-y-6">
          <Card className="border-2 shadow-soft">
            <CardHeader>
              <CardTitle className="text-xl">Pending Actions</CardTitle>
              <CardDescription>Items requiring your attention</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-start gap-3 p-4 bg-yellow-50 border-2 border-yellow-200 rounded-xl">
                  <AlertCircle className="h-6 w-6 text-yellow-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-gray-900">15 applications need review</p>
                    <p className="text-xs text-gray-600">AI flagged for manual screening</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-4 bg-blue-50 border-2 border-blue-200 rounded-xl">
                  <Clock className="h-6 w-6 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-gray-900">3 interviews today</p>
                    <p className="text-xs text-gray-600">Don't forget to prepare questions</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-4 bg-emerald-50 border-2 border-emerald-200 rounded-xl">
                  <CheckCircle className="h-6 w-6 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-gray-900">5 candidates ready for offer</p>
                    <p className="text-xs text-gray-600">Recommended by AI analysis</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 shadow-soft">
            <CardHeader>
              <CardTitle className="text-xl">AI Insights</CardTitle>
              <CardDescription>Recruitment analytics</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between text-sm mb-3">
                    <span className="text-gray-700 font-medium">High Quality Applications</span>
                    <span className="font-bold text-emerald-600">62%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div className="bg-gradient-to-r from-emerald-500 to-teal-500 h-3 rounded-full shadow-sm" style={{ width: "62%" }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-3">
                    <span className="text-gray-700 font-medium">Average Time to Hire</span>
                    <span className="font-bold text-blue-600">12 days</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div className="bg-gradient-to-r from-blue-500 to-cyan-500 h-3 rounded-full shadow-sm" style={{ width: "75%" }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-3">
                    <span className="text-gray-700 font-medium">AI Accuracy Rate</span>
                    <span className="font-bold text-purple-600">89%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div className="bg-gradient-to-r from-purple-500 to-pink-500 h-3 rounded-full shadow-sm" style={{ width: "89%" }} />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
