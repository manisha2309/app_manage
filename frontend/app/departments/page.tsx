// "use client";

// import { useState, useEffect } from "react";
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
// import { Button } from "@/components/ui/button";
// import { Input } from "@/components/ui/input";
// import { Badge } from "@/components/ui/badge";
// import { Navbar } from "@/components/layout/Navbar";
// import { Plus, Users, Edit, Trash2, MapPin } from "lucide-react";
// import {
//   Dialog,
//   DialogContent,
//   DialogHeader,
//   DialogTitle,
//   DialogTrigger,
// } from "@/components/ui/dialog";
// import { Label } from "@/components/ui/label";

// export default function DepartmentsPage() {
//   const [isDialogOpen, setIsDialogOpen] = useState(false);
//   const [departments, setDepartments] = useState<any[]>([]);
//   const [formData, setFormData] = useState({
//     name: "",
//     headOfDepartment: "",
//     totalEmployees: 0,
//     openPositions: 0,
//     location: "",
//     description: "",
//   });

//   useEffect(() => {
//     const savedDepartments = localStorage.getItem("departments");
//     if (savedDepartments) {
//       setDepartments(JSON.parse(savedDepartments));
//     }
//   }, []);

//   const handleCreateDepartment = () => {
//     if (!formData.name || !formData.headOfDepartment) {
//       alert("Please fill in required fields (Department Name and Head of Department)");
//       return;
//     }

//     const newDepartment = {
//       id: Date.now(),
//       ...formData,
//       totalEmployees: Number(formData.totalEmployees) || 0,
//       openPositions: Number(formData.openPositions) || 0,
//     };

//     const updatedDepartments = [...departments, newDepartment];
//     setDepartments(updatedDepartments);
//     localStorage.setItem("departments", JSON.stringify(updatedDepartments));
//     setIsDialogOpen(false);
    
//     // Reset form
//     setFormData({
//       name: "",
//       headOfDepartment: "",
//       totalEmployees: 0,
//       openPositions: 0,
//       location: "",
//       description: "",
//     });
//   };

//   const handleDeleteDepartment = (id: number) => {
//     const updatedDepartments = departments.filter(dept => dept.id !== id);
//     setDepartments(updatedDepartments);
//     localStorage.setItem("departments", JSON.stringify(updatedDepartments));
//   };

//   return (
//     <>
//       <Navbar />
//       <main className="bg-gray-50 min-h-screen p-6">
//         <div className="max-w-7xl mx-auto">
//           {/* Header */}
//           <div className="flex items-center justify-between mb-6">
//             <div>
//               <h1 className="text-2xl font-semibold text-gray-900">Departments</h1>
//               <p className="text-gray-600 mt-1">Manage organization departments and teams</p>
//             </div>
//             <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
//               <DialogTrigger asChild>
//                 <Button>
//                   <Plus className="h-4 w-4 mr-2" />
//                   Create Department
//                 </Button>
//               </DialogTrigger>
//               <DialogContent className="max-w-2xl bg-white">
//                 <DialogHeader>
//                   <DialogTitle className="text-gray-900">Create New Department</DialogTitle>
//                 </DialogHeader>
//                 <div className="space-y-4 mt-4">
//                   <div>
//                     <Label className="text-gray-900">Department Name *</Label>
//                     <Input 
//                       placeholder="e.g. Engineering" 
//                       value={formData.name}
//                       onChange={(e) => setFormData({ ...formData, name: e.target.value })}
//                     />
//                   </div>
//                   <div>
//                     <Label className="text-gray-900">Head of Department *</Label>
//                     <Input 
//                       placeholder="Department head name" 
//                       value={formData.headOfDepartment}
//                       onChange={(e) => setFormData({ ...formData, headOfDepartment: e.target.value })}
//                     />
//                   </div>
//                   <div className="grid grid-cols-2 gap-4">
//                     <div>
//                       <Label className="text-gray-900">Total Employees</Label>
//                       <Input 
//                         type="number" 
//                         placeholder="0" 
//                         value={formData.totalEmployees}
//                         onChange={(e) => setFormData({ ...formData, totalEmployees: Number(e.target.value) })}
//                       />
//                     </div>
//                     <div>
//                       <Label className="text-gray-900">Open Positions</Label>
//                       <Input 
//                         type="number" 
//                         placeholder="0" 
//                         value={formData.openPositions}
//                         onChange={(e) => setFormData({ ...formData, openPositions: Number(e.target.value) })}
//                       />
//                     </div>
//                   </div>
//                   <div>
//                     <Label className="text-gray-900">Location</Label>
//                     <Input 
//                       placeholder="Office location" 
//                       value={formData.location}
//                       onChange={(e) => setFormData({ ...formData, location: e.target.value })}
//                     />
//                   </div>
//                   <div>
//                     <Label className="text-gray-900">Description</Label>
//                     <textarea
//                       className="w-full min-h-[100px] px-3 py-2 border rounded-md bg-white text-gray-900"
//                       placeholder="Department description and responsibilities..."
//                       value={formData.description}
//                       onChange={(e) => setFormData({ ...formData, description: e.target.value })}
//                     />
//                   </div>
//                   <div className="flex justify-end gap-3 pt-4">
//                     <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
//                       Cancel
//                     </Button>
//                     <Button onClick={handleCreateDepartment}>Create Department</Button>
//                   </div>
//                 </div>
//               </DialogContent>
//             </Dialog>
//           </div>

//           {/* Stats Overview */}
//           <div className="grid grid-cols-3 gap-4 mb-6">
//             <Card>
//               <CardContent className="p-6">
//                 <div className="text-sm text-gray-600 mb-1">Total Departments</div>
//                 <div className="text-3xl font-bold">{departments.length}</div>
//               </CardContent>
//             </Card>
//             <Card>
//               <CardContent className="p-6">
//                 <div className="text-sm text-gray-600 mb-1">Total Employees</div>
//                 <div className="text-3xl font-bold">
//                   {departments.reduce((sum, dept) => sum + (dept.totalEmployees || 0), 0)}
//                 </div>
//               </CardContent>
//             </Card>
//             <Card>
//               <CardContent className="p-6">
//                 <div className="text-sm text-gray-600 mb-1">Open Positions</div>
//                 <div className="text-3xl font-bold text-blue-600">
//                   {departments.reduce((sum, dept) => sum + (dept.openPositions || 0), 0)}
//                 </div>
//               </CardContent>
//             </Card>
//           </div>

//           {/* Department Cards */}
//           <div className="grid md:grid-cols-2 gap-6">
//             {departments.length === 0 ? (
//               <div className="col-span-2 text-center py-12">
//                 <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
//                 <h3 className="text-lg font-semibold text-gray-900 mb-2">No departments yet</h3>
//                 <p className="text-gray-600 mb-4">Create your first department to get started</p>
//                 <Button onClick={() => setIsDialogOpen(true)}>
//                   <Plus className="h-4 w-4 mr-2" />
//                   Create Department
//                 </Button>
//               </div>
//             ) : (
//               departments.map((dept) => (
//               <Card key={dept.id} className="hover:shadow-md transition-shadow">
//                 <CardHeader className="border-b bg-white pb-4">
//                   <div className="flex items-start justify-between">
//                     <div className="flex items-center gap-3">
//                       <div className="h-12 w-12 bg-gradient-to-br from-blue-500 to-purple-500 rounded-lg flex items-center justify-center">
//                         <Users className="h-6 w-6 text-white" />
//                       </div>
//                       <div>
//                         <CardTitle className="text-xl">{dept.name}</CardTitle>
//                         <p className="text-sm text-gray-600 mt-1">
//                           Led by {dept.headOfDepartment}
//                         </p>
//                       </div>
//                     </div>
//                     <div className="flex gap-1">
//                       <Button variant="ghost" size="sm">
//                         <Edit className="h-4 w-4" />
//                       </Button>
//                       <Button 
//                         variant="ghost" 
//                         size="sm" 
//                         onClick={() => handleDeleteDepartment(dept.id)}
//                       >
//                         <Trash2 className="h-4 w-4 text-red-500" />
//                       </Button>
//                     </div>
//                   </div>
//                 </CardHeader>
//                 <CardContent className="pt-4">
//                   <p className="text-gray-600 text-sm mb-4">{dept.description}</p>

//                   <div className="flex items-center text-sm text-gray-600 mb-4">
//                     <MapPin className="h-4 w-4 mr-2" />
//                     {dept.location}
//                   </div>

//                   <div className="grid grid-cols-2 gap-4 pt-4 border-t">
//                     <div>
//                       <div className="text-2xl font-bold text-gray-900">
//                         {dept.totalEmployees}
//                       </div>
//                       <div className="text-xs text-gray-600">Total Employees</div>
//                     </div>
//                     <div>
//                       <div className="text-2xl font-bold text-blue-600">
//                         {dept.openPositions}
//                       </div>
//                       <div className="text-xs text-gray-600">Open Positions</div>
//                     </div>
//                   </div>

//                   <Button className="w-full mt-4" variant="outline">
//                     View Department Details
//                   </Button>
//                 </CardContent>
//               </Card>
//             ))
//             )}
//           </div>
//         </div>
//       </main>
//     </>
//   );
// }


"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Navbar } from "@/components/layout/Navbar";
import { Plus, Users, Edit, Trash2, MapPin } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

export default function DepartmentsPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [departments, setDepartments] = useState<any[]>([]);
  const [userRole, setUserRole] = useState("ADMIN");
  const [formData, setFormData] = useState({
    name: "",
    headOfDepartment: "",
    totalEmployees: 0,
    openPositions: 0,
    location: "",
    description: "",
  });

  // useEffect(() => {
  //   const role = localStorage.getItem("userRole") || "ADMIN";
  //   setUserRole(role);
  //   const savedDepartments = localStorage.getItem("departments");
  //   if (savedDepartments) {
  //     setDepartments(JSON.parse(savedDepartments));
  //   }
  // }, []);
  useEffect(() => {
    const role = localStorage.getItem("userRole") || "ADMIN";
    setUserRole(role);
    loadDepartments();
  }, []);

  const loadDepartments = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("http://localhost:3001/api/departments", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        // Map database format to display format
        const formatted = data.map((dept: any) => ({
          id: dept.id,
          name: dept.name,
          description: dept.description || "",
          headOfDepartment: dept.headOfDepartment || "Not assigned",
          totalEmployees: dept.totalEmployees || 0,
          openPositions: dept._count?.jobs || 0,
          location: dept.location || "",
        }));
        setDepartments(formatted);
      }
    } catch (err) {
      console.error("Failed to load departments:", err);
    }
  };

  // const handleCreateDepartment = () => {
  //   if (!formData.name || !formData.headOfDepartment) {
  //     alert("Please fill in required fields (Department Name and Head of Department)");
  //     return;
  //   }

  //   const newDepartment = {
  //     id: Date.now(),
  //     ...formData,
  //     totalEmployees: Number(formData.totalEmployees) || 0,
  //     openPositions: Number(formData.openPositions) || 0,
  //   };

  //   const updatedDepartments = [...departments, newDepartment];
  //   setDepartments(updatedDepartments);
  //   localStorage.setItem("departments", JSON.stringify(updatedDepartments));
  //   setIsDialogOpen(false);
  //   setFormData({ name: "", headOfDepartment: "", totalEmployees: 0, openPositions: 0, location: "", description: "" });
  // };
const handleCreateDepartment = async () => {
    if (!formData.name) {
      alert("Please fill in Department Name");
      return;
    }
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("http://localhost:3001/api/departments", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: formData.name, description: formData.description }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.message || "Failed to create department");
        return;
      }
      const newDept = {
        id: data.id,
        name: data.name,
        description: data.description || "",
        headOfDepartment: formData.headOfDepartment || "Not assigned",
        totalEmployees: Number(formData.totalEmployees) || 0,
        openPositions: 0,
        location: formData.location || "",
      };
      setDepartments([...departments, newDept]);
      setIsDialogOpen(false);
      setFormData({ name: "", headOfDepartment: "", totalEmployees: 0, openPositions: 0, location: "", description: "" });
    } catch (err) {
      alert("Something went wrong. Please try again.");
    }
  };
  // const handleDeleteDepartment = (id: number) => {
  //   if (userRole !== "ADMIN") {
  //     alert("Only admins can delete departments");
  //     return;
  //   }
  //   if (!confirm("Are you sure you want to delete this department?")) return;
  //   const updatedDepartments = departments.filter(dept => dept.id !== id);
  //   setDepartments(updatedDepartments);
  //   localStorage.setItem("departments", JSON.stringify(updatedDepartments));
  // };
const handleDeleteDepartment = async (id: any) => {
    if (userRole !== "ADMIN") {
      alert("Only admins can delete departments");
      return;
    }
    if (!confirm("Are you sure you want to delete this department?")) return;
    try {
      const token = localStorage.getItem("token");
      await fetch(`http://localhost:3001/api/departments/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch (err) {
      console.error("Delete failed:", err);
    }
    setDepartments(departments.filter(d => d.id !== id));
  };
  return (
    <>
      <Navbar />
      <main className="bg-gray-50 min-h-screen p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-semibold text-gray-900">Departments</h1>
              <p className="text-gray-600 mt-1">Manage organization departments and teams</p>
            </div>

            {/* Create Department - Admin only */}
            {userRole === "ADMIN" && (
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Department
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl bg-white">
                  <DialogHeader>
                    <DialogTitle className="text-gray-900">Create New Department</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 mt-4">
                    <div>
                      <Label className="text-gray-900">Department Name *</Label>
                      <Input placeholder="e.g. Engineering" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
                    </div>
                    <div>
                      <Label className="text-gray-900">Head of Department *</Label>
                      <Input placeholder="Department head name" value={formData.headOfDepartment} onChange={(e) => setFormData({ ...formData, headOfDepartment: e.target.value })} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-gray-900">Total Employees</Label>
                        <Input type="number" placeholder="0" value={formData.totalEmployees} onChange={(e) => setFormData({ ...formData, totalEmployees: Number(e.target.value) })} />
                      </div>
                      <div>
                        <Label className="text-gray-900">Open Positions</Label>
                        <Input type="number" placeholder="0" value={formData.openPositions} onChange={(e) => setFormData({ ...formData, openPositions: Number(e.target.value) })} />
                      </div>
                    </div>
                    <div>
                      <Label className="text-gray-900">Location</Label>
                      <Input placeholder="Office location" value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} />
                    </div>
                    <div>
                      <Label className="text-gray-900">Description</Label>
                      <textarea
                        className="w-full min-h-[100px] px-3 py-2 border rounded-md bg-white text-gray-900"
                        placeholder="Department description and responsibilities..."
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      />
                    </div>
                    <div className="flex justify-end gap-3 pt-4">
                      <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                      <Button onClick={handleCreateDepartment}>Create Department</Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </div>

          {/* Stats Overview */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <Card>
              <CardContent className="p-6">
                <div className="text-sm text-gray-600 mb-1">Total Departments</div>
                <div className="text-3xl font-bold">{departments.length}</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="text-sm text-gray-600 mb-1">Total Employees</div>
                <div className="text-3xl font-bold">{departments.reduce((sum, dept) => sum + (dept.totalEmployees || 0), 0)}</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="text-sm text-gray-600 mb-1">Open Positions</div>
                <div className="text-3xl font-bold text-blue-600">{departments.reduce((sum, dept) => sum + (dept.openPositions || 0), 0)}</div>
              </CardContent>
            </Card>
          </div>

          {/* Department Cards */}
          <div className="grid md:grid-cols-2 gap-6">
            {departments.length === 0 ? (
              <div className="col-span-2 text-center py-12">
                <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No departments yet</h3>
                <p className="text-gray-600 mb-4">Create your first department to get started</p>
                {userRole === "ADMIN" && (
                  <Button onClick={() => setIsDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Department
                  </Button>
                )}
              </div>
            ) : (
              departments.map((dept) => (
                <Card key={dept.id} className="hover:shadow-md transition-shadow">
                  <CardHeader className="border-b bg-white pb-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 bg-gradient-to-br from-blue-500 to-purple-500 rounded-lg flex items-center justify-center">
                          <Users className="h-6 w-6 text-white" />
                        </div>
                        <div>
                          <CardTitle className="text-xl">{dept.name}</CardTitle>
                          <p className="text-sm text-gray-600 mt-1">Led by {dept.headOfDepartment}</p>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm">
                          <Edit className="h-4 w-4" />
                        </Button>
                        {/* Delete - Admin only */}
                        {userRole === "ADMIN" && (
                          <Button variant="ghost" size="sm" onClick={() => handleDeleteDepartment(dept.id)}>
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-4">
                    <p className="text-gray-600 text-sm mb-4">{dept.description}</p>
                    <div className="flex items-center text-sm text-gray-600 mb-4">
                      <MapPin className="h-4 w-4 mr-2" />
                      {dept.location}
                    </div>
                    <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                      <div>
                        <div className="text-2xl font-bold text-gray-900">{dept.totalEmployees}</div>
                        <div className="text-xs text-gray-600">Total Employees</div>
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-blue-600">{dept.openPositions}</div>
                        <div className="text-xs text-gray-600">Open Positions</div>
                      </div>
                    </div>
                    <Button className="w-full mt-4" variant="outline">View Department Details</Button>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </main>
    </>
  );
}