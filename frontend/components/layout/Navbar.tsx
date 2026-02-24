"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, Settings, User } from "lucide-react";

export function Navbar() {
  const router = useRouter();

  const handleLogout = () => {
    localStorage.removeItem("userType");
    router.push("/login");
  };

  return (
    <nav className="bg-slate-800 text-white h-14 flex items-center px-4 sticky top-0 z-50 shadow-md backdrop-blur-sm">
      <div className="flex items-center flex-1">
        <Link href="/admin" className="flex items-center space-x-2 hover:opacity-80 transition-all duration-300 cursor-pointer transform hover:scale-105">
          <img src="/pristine-forests.jpg" alt="Pristine Forests" className="h-8 w-8 rounded object-cover" />
          <div>
            <span className="font-semibold text-base">Pristine Forests</span>
            <span className="text-xs text-gray-300 ml-2">Recruit</span>
          </div>
        </Link>

        <div className="flex items-center space-x-1 ml-8">
          <Link href="/admin" className="px-4 py-2 text-sm hover:bg-slate-700 rounded transition-all duration-300 cursor-pointer transform hover:scale-105">
            Home
          </Link>
          <Link href="/jobs" className="px-4 py-2 text-sm hover:bg-slate-700 rounded transition-all duration-300 cursor-pointer transform hover:scale-105">
            Job Openings
          </Link>
          <Link href="/candidates" className="px-4 py-2 text-sm hover:bg-slate-700 rounded transition-all duration-300 cursor-pointer transform hover:scale-105">
            Candidates
          </Link>
          <Link href="/interviews" className="px-4 py-2 text-sm hover:bg-slate-700 rounded transition-all duration-300 cursor-pointer transform hover:scale-105">
            Interviews
          </Link>
          <Link href="/referrals" className="px-4 py-2 text-sm hover:bg-slate-700 rounded transition-all duration-300 cursor-pointer transform hover:scale-105">
            Referrals
          </Link>
          <Link href="/departments" className="px-4 py-2 text-sm hover:bg-slate-700 rounded transition-all duration-300 cursor-pointer transform hover:scale-105">
            Departments
          </Link>
        </div>
      </div>

      <div className="flex items-center space-x-2">
        <button className="p-2 hover:bg-slate-700 rounded relative transition-all duration-300 transform hover:scale-110">
          <Bell className="h-5 w-5" />
          <span className="absolute top-1 right-1 h-2 w-2 bg-red-500 rounded-full animate-pulse"></span>
        </button>
        <button className="p-2 hover:bg-slate-700 rounded transition-all duration-300 transform hover:scale-110">
          <Settings className="h-5 w-5" />
        </button>
        <div className="relative group">
          <button 
            className="p-2 hover:bg-slate-700 rounded transition-all duration-300 transform hover:scale-110" 
            onClick={handleLogout}
          >
            <User className="h-5 w-5" />
          </button>
          <div className="absolute right-0 top-full mt-1 bg-white text-gray-900 text-xs py-1 px-2 rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap">
            Logout
          </div>
        </div>
      </div>
    </nav>
  );
}
