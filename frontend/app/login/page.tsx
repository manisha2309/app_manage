// "use client";

// import { useState } from "react";
// import { useRouter } from "next/navigation";
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
// import { Button } from "@/components/ui/button";
// import { Input } from "@/components/ui/input";
// import { Label } from "@/components/ui/label";
// import { User, Lock } from "lucide-react";

// export default function LoginPage() {
//   const [username, setUsername] = useState("");
//   const [password, setPassword] = useState("");
//   const [error, setError] = useState("");
//   const router = useRouter();



// const handleLogin = async (e: React.FormEvent) => {
//     e.preventDefault();
//     setError("");

//     if (!username || !password) {
//       setError("Please enter your email and password");
//       return;
//     }

//     // Admin bypass
//     if (username === "admin" && password === "admin") {
//       localStorage.setItem("token", "admin-token-bypass");
//       localStorage.setItem("userType", "admin");
//       router.push("/admin");
//       return;
//     }

//     // User bypass
//     if (username === "user" && password === "user") {
//       localStorage.setItem("userType", "applicant");
//       router.push("/applicant");
//       return;
//     }

//     // Try admin login first (User table)
//     try {
//       const adminRes = await fetch("http://localhost:3001/api/auth/login", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({ email: username, password }),
//       });

//       if (adminRes.ok) {
//         const data = await adminRes.json();
//         localStorage.setItem("token", data.token);
//         localStorage.setItem("userType", "admin");
//         localStorage.setItem("registeredName", data.user?.fullName || "");
//         localStorage.setItem("registeredEmail", data.user?.email || "");
//         router.push("/admin");
//         return;
//       }
//     } catch (err) {
//       // admin login failed, try applicant
//     }

//     // Try applicant login (CandidateAccount table)
//     try {
//       const appRes = await fetch("http://localhost:3001/api/auth/applicant/login", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({ email: username, password }),
//       });

//       if (appRes.ok) {
//         const data = await appRes.json();
//         localStorage.setItem("token", data.token);
// localStorage.setItem("userType", "applicant");
// localStorage.setItem("registeredName", data.user?.fullName || "");
// localStorage.setItem("registeredEmail", data.user?.email || "");

// // Fetch full profile including phone
// const meRes = await fetch("http://localhost:3001/api/auth/me", {
//   headers: { Authorization: `Bearer ${data.token}` }
// });
// if (meRes.ok) {
//   const me = await meRes.json();
//   localStorage.setItem("registeredPhone", me.phone || "");
// }
// router.push("/applicant");
//         // localStorage.setItem("token", data.token);
//         // localStorage.setItem("userType", "applicant");
//         // localStorage.setItem("registeredName", data.user?.fullName || "");
//         // localStorage.setItem("registeredEmail", data.user?.email || "");
//         // localStorage.setItem("registeredPhone", "");
//         // router.push("/applicant");
//         return;
//       }

//       setError("Invalid email or password");

//     } catch (err) {
//       setError("Something went wrong. Please try again.");
//     }
//   };

//   return (
//     <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex items-center justify-center p-4">
//       <Card className="w-full max-w-md shadow-2xl border-0 bg-white">
//         <CardHeader className="space-y-6 text-center pb-8 pt-10">
//           <div className="flex justify-center">
//             <img src="/pristine-forests.jpg" alt="Pristine Forests" className="h-32 w-auto" />
//           </div>
//           <div>
//             <p className="text-lg font-semibold text-teal-600 mt-2">Recruit</p>
//             <p className="text-gray-500 text-sm mt-2">Sign in to your account</p>
//           </div>
//         </CardHeader>
//         <CardContent className="pb-8 px-8">
//           <form onSubmit={handleLogin} className="space-y-5">
//             <div className="space-y-2">
             
//               <Label htmlFor="username" className="text-gray-700 font-medium">Email / Username</Label>
//               <div className="relative">
//                 <User className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
//                 <Input
//                   id="username"
//                   type="text"
                  
//                   placeholder="Enter email or username"
//                   value={username}
//                   // onChange={(e) => setUsername(e.target.value)}
//                   onChange={(e) => { setUsername(e.target.value); setError(""); }}
//                   className="pl-10 h-11 border-gray-300 focus:border-teal-500 focus:ring-teal-500"
//                   required
//                 />
//               </div>
//             </div>

//             <div className="space-y-2">
//               <Label htmlFor="password" className="text-gray-700 font-medium">Password</Label>
//               <div className="relative">
//                 <Lock className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
//                 <Input
//                   id="password"
//                   type="password"
//                   placeholder="Enter password"
//                   value={password}
//                   // onChange={(e) => setPassword(e.target.value)}
//                   onChange={(e) => { setPassword(e.target.value); setError(""); }}
//                   className="pl-10 h-11 border-gray-300 focus:border-teal-500 focus:ring-teal-500"
//                   required
//                 />
//               </div>
//             </div>

//             {error && (
//               <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm">
//                 {error}
//               </div>
//             )}

//             <Button type="submit" className="w-full h-11 text-base bg-teal-600 hover:bg-teal-700 text-white" size="lg">
//               Sign In
//             </Button>

          
//             <div className="text-center text-sm text-gray-500 mt-6 pt-6 border-t border-gray-200">
//   <p>Don't have an account?{" "}
//     <a href="/register" className="text-teal-600 hover:text-teal-700 font-medium">
//       Register here
//     </a>
//   </p>
//   <p className="font-medium text-gray-600 mt-3 mb-2">Demo Credentials:</p>
//   <p className="mt-1">Admin: <span className="font-medium text-gray-700">admin/admin</span></p>
//   <p>Applicant: <span className="font-medium text-gray-700">user/user</span></p>
 
// </div>
//           </form>
//         </CardContent>
//       </Card>
//     </div>
//   );
// }

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User, Lock } from "lucide-react";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!username || !password) {
      setError("Please enter your email and password");
      return;
    }

    // Admin bypass (demo)
    if (username === "admin" && password === "admin") {
      localStorage.setItem("token", "admin-token-bypass");
      localStorage.setItem("userType", "admin");
      localStorage.setItem("userRole", "ADMIN");
      localStorage.setItem("registeredName", "Admin");
      router.push("/admin");
      return;
    }

    // User bypass (demo)
    if (username === "user" && password === "user") {
      localStorage.setItem("userType", "applicant");
      localStorage.setItem("userRole", "CANDIDATE");
      router.push("/applicant");
      return;
    }

    // Try admin/recruiter login first (User table)
    try {
      const adminRes = await fetch("http://localhost:3001/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: username, password }),
      });

      if (adminRes.ok) {
        const data = await adminRes.json();
        localStorage.setItem("token", data.token);
        // KEY FIX: save userRole so recruiter vs admin is known
        localStorage.setItem("userRole", data.user?.role || "ADMIN");
        localStorage.setItem("userType", data.user?.role === "RECRUITER" ? "recruiter" : "admin");
        localStorage.setItem("registeredName", data.user?.fullName || "");
        localStorage.setItem("registeredEmail", data.user?.email || "");
        router.push("/admin");
        return;
      }
    } catch (err) {
      // admin login failed, try applicant
    }

    // Try applicant login (CandidateAccount table)
    try {
      const appRes = await fetch("http://localhost:3001/api/auth/applicant/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: username, password }),
      });

      if (appRes.ok) {
        const data = await appRes.json();
        localStorage.setItem("token", data.token);
        localStorage.setItem("userType", "applicant");
        localStorage.setItem("userRole", "CANDIDATE");
        localStorage.setItem("registeredName", data.user?.fullName || "");
        localStorage.setItem("registeredEmail", data.user?.email || "");

        // Fetch full profile including phone
        const meRes = await fetch("http://localhost:3001/api/auth/me", {
          headers: { Authorization: `Bearer ${data.token}` },
        });
        if (meRes.ok) {
          const me = await meRes.json();
          localStorage.setItem("registeredPhone", me.phone || "");
        }

        router.push("/applicant");
        return;
      }

      setError("Invalid email or password");
    } catch (err) {
      setError("Something went wrong. Please try again.");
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
              <Label htmlFor="username" className="text-gray-700 font-medium">Email / Username</Label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <Input
                  id="username"
                  type="text"
                  placeholder="Enter email or username"
                  value={username}
                  onChange={(e) => { setUsername(e.target.value); setError(""); }}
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
                  onChange={(e) => { setPassword(e.target.value); setError(""); }}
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

            <Button
              type="submit"
              className="w-full h-11 text-base bg-teal-600 hover:bg-teal-700 text-white"
              size="lg"
            >
              Sign In
            </Button>

            <div className="text-center text-sm text-gray-500 mt-6 pt-6 border-t border-gray-200">
              <p>
                Don't have an account?{" "}
                <a href="/register" className="text-teal-600 hover:text-teal-700 font-medium">
                  Register here
                </a>
              </p>
              <p className="font-medium text-gray-600 mt-3 mb-2">Demo Credentials:</p>
              <p className="mt-1">Admin: <span className="font-medium text-gray-700">admin / admin</span></p>
              <p className="text-xs text-gray-400 mt-1">(Use email + password for registered accounts)</p>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}