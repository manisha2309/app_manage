"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User, Lock } from "lucide-react";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // if (username === "admin" && password === "admin") {
    //   localStorage.setItem("token", "admin-token-bypass");
    //   router.push("/admin");
    if (username === "admin" && password === "admin") {
  localStorage.setItem("token", "admin-token-bypass");
  localStorage.setItem("userType", "admin");
  router.push("/admin");
    } else if (username === "user" && password === "user") {
      localStorage.setItem("userType", "applicant");
      router.push("/applicant");
    } else {
      setError("Invalid username or password");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-2xl border-0 bg-white">
        <CardHeader className="space-y-6 text-center pb-8 pt-10">
          <div className="flex justify-center">
            <img src="/pristine-forests.jpg" alt="Pristine Forests" className="h-32 w-auto" />
          </div>
          <div>
            <p className="text-lg font-semibold text-teal-600 mt-2">Recruit</p>
            <p className="text-gray-500 text-sm mt-2">Sign in to your account</p>
          </div>
        </CardHeader>
        <CardContent className="pb-8 px-8">
          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="username" className="text-gray-700 font-medium">Username</Label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <Input
                  id="username"
                  type="text"
                  placeholder="Enter username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="pl-10 h-11 border-gray-300 focus:border-teal-500 focus:ring-teal-500"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-gray-700 font-medium">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 h-11 border-gray-300 focus:border-teal-500 focus:ring-teal-500"
                  required
                />
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full h-11 text-base bg-teal-600 hover:bg-teal-700 text-white" size="lg">
              Sign In
            </Button>

            <div className="text-center text-sm text-gray-500 mt-6 pt-6 border-t border-gray-200">
              <p className="font-medium text-gray-600 mb-2">Demo Credentials:</p>
              <p className="mt-1">Admin: <span className="font-medium text-gray-700">admin/admin</span></p>
              <p>Applicant: <span className="font-medium text-gray-700">user/user</span></p>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

