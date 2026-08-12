import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Edit, Trash2, Shield, Key, Loader2, Plus, X } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getStaff, register, updateStaff, deleteStaff, resetStaffPassword, toggleStaffStatus } from "../https";
import { enqueueSnackbar } from "notistack";
import { usePermission } from "../hooks/usePermission";

const Staff = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  
  const [formData, setFormData] = useState({
    name: "", email: "", phone: "", role: "Waiter", password: ""
  });
  
  const [passwordData, setPasswordData] = useState("");

  const queryClient = useQueryClient();
  const { hasRole, hasPermission } = usePermission();

  useEffect(() => {
    document.title = "POS | Staff";
  }, []);

  const { data: staffData, isLoading, isError } = useQuery({
    queryKey: ["staff"],
    queryFn: getStaff
  });

  const staffMembers = staffData?.data?.data || [];

  const addStaffMutation = useMutation({
    mutationFn: register,
    onSuccess: () => {
      enqueueSnackbar("Staff added successfully", { variant: "success" });
      queryClient.invalidateQueries(["staff"]);
      setIsModalOpen(false);
    },
    onError: (error) => enqueueSnackbar(error.response?.data?.message || "Failed to add staff", { variant: "error" })
  });

  const updateStaffMutation = useMutation({
    mutationFn: updateStaff,
    onSuccess: () => {
      enqueueSnackbar("Staff updated successfully", { variant: "success" });
      queryClient.invalidateQueries(["staff"]);
      setIsModalOpen(false);
    },
    onError: (error) => enqueueSnackbar(error.response?.data?.message || "Failed to update staff", { variant: "error" })
  });

  const deleteStaffMutation = useMutation({
    mutationFn: deleteStaff,
    onSuccess: () => {
      enqueueSnackbar("Staff deleted", { variant: "success" });
      queryClient.invalidateQueries(["staff"]);
    },
    onError: (error) => enqueueSnackbar(error.response?.data?.message || "Failed to delete staff", { variant: "error" })
  });

  const toggleStatusMutation = useMutation({
    mutationFn: toggleStaffStatus,
    onSuccess: () => {
      enqueueSnackbar("Status toggled", { variant: "success" });
      queryClient.invalidateQueries(["staff"]);
    },
    onError: (error) => enqueueSnackbar(error.response?.data?.message || "Failed to toggle status", { variant: "error" })
  });

  const resetPasswordMutation = useMutation({
    mutationFn: resetStaffPassword,
    onSuccess: () => {
      enqueueSnackbar("Password reset successfully", { variant: "success" });
      setIsPasswordModalOpen(false);
    },
    onError: (error) => enqueueSnackbar(error.response?.data?.message || "Failed to reset password", { variant: "error" })
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingStaff) {
      updateStaffMutation.mutate({ id: editingStaff._id, name: formData.name, phone: formData.phone, role: formData.role });
    } else {
      addStaffMutation.mutate(formData);
    }
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (editingStaff && passwordData.length >= 6) {
      resetPasswordMutation.mutate({ id: editingStaff._id, password: passwordData });
    } else {
      enqueueSnackbar("Password must be at least 6 characters", { variant: "warning" });
    }
  };

  const openAddModal = () => {
    setEditingStaff(null);
    setFormData({ name: "", email: "", phone: "", role: "Waiter", password: "" });
    setIsModalOpen(true);
  };

  const openEditModal = (staff) => {
    setEditingStaff(staff);
    setFormData({ name: staff.name, email: staff.email, phone: staff.phone || "", role: staff.role, password: "" });
    setIsModalOpen(true);
  };

  const openPasswordModal = (staff) => {
    setEditingStaff(staff);
    setPasswordData("");
    setIsPasswordModalOpen(true);
  };

  const filteredStaff = staffMembers.filter(s => 
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    s.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="h-full flex flex-col bg-white rounded-xl shadow-sm border border-gray-100 relative"
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center p-6 border-b border-gray-100 gap-4">
        <h1 className="text-2xl font-bold text-gray-800 tracking-tight">Staff Management</h1>

        <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Search staff..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1E7B44]/20 focus:border-[#1E7B44] transition-all"
            />
          </div>
          {hasRole(['Manager']) && (
            <button onClick={openAddModal} className="bg-[#1E7B44] hover:bg-green-800 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors shadow-sm whitespace-nowrap flex items-center gap-2 w-full sm:w-auto justify-center">
              <Plus size={16} /> Add Staff
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="animate-spin text-[#1E7B44]" size={32} />
          </div>
        ) : isError ? (
          <div className="flex items-center justify-center h-full text-red-500 font-semibold">
            Failed to load staff data.
          </div>
        ) : (
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-xs text-gray-500 font-semibold uppercase tracking-wider">
                <th className="py-4 px-6 font-medium">Name</th>
                <th className="py-4 px-6 font-medium">Role</th>
                <th className="py-4 px-6 font-medium">Email</th>
                <th className="py-4 px-6 font-medium">Status</th>
                <th className="py-4 px-6 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-sm divide-y divide-gray-50">
              {filteredStaff.map((staff) => (
                <tr key={staff._id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#1E7B44]/10 flex items-center justify-center text-[#1E7B44] font-bold">
                        {staff.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-800">{staff.name}</p>
                        <p className="text-xs text-gray-500">{staff.phone || "N/A"}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-gray-100 text-gray-700">
                      <Shield size={14} />
                      {staff.role}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-gray-600">{staff.email}</td>
                  <td className="py-4 px-6">
                    <button 
                      onClick={() => hasRole(['Manager']) && toggleStatusMutation.mutate(staff._id)}
                      disabled={!hasRole(['Manager']) || toggleStatusMutation.isPending}
                      className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider transition-colors ${staff.isActive !== false ? "bg-green-100 text-green-700 hover:bg-green-200" : "bg-red-100 text-red-700 hover:bg-red-200"} ${!hasRole(['Manager']) && "opacity-80 cursor-default"}`}
                    >
                      {staff.isActive !== false ? "Active" : "Inactive"}
                    </button>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {hasRole(['Manager']) && (
                        <>
                          <button onClick={() => openPasswordModal(staff)} title="Reset Password" className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                            <Key size={18} />
                          </button>
                          <button onClick={() => openEditModal(staff)} title="Edit Staff" className="p-2 text-gray-400 hover:text-[#1E7B44] hover:bg-green-50 rounded-lg transition-colors">
                            <Edit size={18} />
                          </button>
                          <button onClick={() => { if(window.confirm('Delete this staff member?')) deleteStaffMutation.mutate(staff._id); }} title="Delete Staff" className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                            <Trash2 size={18} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredStaff.length === 0 && (
                <tr>
                  <td colSpan="5" className="py-8 text-center text-gray-500">No staff members found.</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
              <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                <h3 className="text-lg font-bold text-gray-800">{editingStaff ? "Edit Staff" : "Add New Staff"}</h3>
                <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                  <input type="text" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1E7B44]/20 focus:border-[#1E7B44] transition-colors" />
                </div>
                {!editingStaff && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                    <input type="email" required value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1E7B44]/20 focus:border-[#1E7B44] transition-colors" />
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <input type="text" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1E7B44]/20 focus:border-[#1E7B44] transition-colors" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                  <select value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1E7B44]/20 focus:border-[#1E7B44] transition-colors">
                    <option value="Admin">Admin</option>
                    <option value="Manager">Manager</option>
                    <option value="Cashier">Cashier</option>
                    <option value="Waiter">Waiter</option>
                    <option value="Kitchen Staff">Kitchen Staff</option>
                  </select>
                </div>
                {!editingStaff && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                    <input type="password" required value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1E7B44]/20 focus:border-[#1E7B44] transition-colors" />
                  </div>
                )}
                <div className="pt-4 flex gap-3">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 px-4 py-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg font-medium transition-colors">Cancel</button>
                  <button type="submit" disabled={addStaffMutation.isPending || updateStaffMutation.isPending} className="flex-1 px-4 py-2 text-white bg-[#1E7B44] hover:bg-green-800 rounded-lg font-medium transition-colors">
                    {editingStaff ? "Update Staff" : "Add Staff"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {isPasswordModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden">
              <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                <h3 className="text-lg font-bold text-gray-800">Reset Password</h3>
                <button onClick={() => setIsPasswordModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
              </div>
              <form onSubmit={handlePasswordSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                  <input type="password" required minLength="6" value={passwordData} onChange={e => setPasswordData(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1E7B44]/20 focus:border-[#1E7B44] transition-colors" />
                </div>
                <div className="pt-4 flex gap-3">
                  <button type="button" onClick={() => setIsPasswordModalOpen(false)} className="flex-1 px-4 py-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg font-medium transition-colors">Cancel</button>
                  <button type="submit" disabled={resetPasswordMutation.isPending} className="flex-1 px-4 py-2 text-white bg-blue-600 hover:bg-blue-700 rounded-lg font-medium transition-colors">
                    Reset
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default Staff;
