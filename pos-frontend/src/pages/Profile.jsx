import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { LogOut } from "lucide-react";
import { useDispatch } from "react-redux";
import { removeUser } from "../redux/slices/userSlice";

const Profile = () => {
  const [activeTab, setActiveTab] = useState("personal");
  const dispatch = useDispatch();

  useEffect(() => {
    document.title = "POS | My Profile";
  }, []);

  const handleLogout = () => {
    dispatch(removeUser());
  };

  const tabs = [
    { id: "personal", label: "Personal Info" },
    { id: "security", label: "Security" },
    { id: "activity", label: "Activity Log" }
  ];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="h-full flex flex-col max-w-4xl mx-auto"
    >
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800 tracking-tight">My Profile</h1>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col md:flex-row h-full">
        {/* Sidebar / Info */}
        <div className="w-full md:w-72 border-r border-gray-100 p-6 md:p-8 flex flex-col items-center border-b md:border-b-0">
          <div className="w-24 h-24 rounded-full bg-gray-200 border-4 border-white shadow-md overflow-hidden mb-4">
            <img src="https://ui-avatars.com/api/?name=Admin+User&background=1E7B44&color=fff&size=150" alt="Avatar" className="w-full h-full object-cover" />
          </div>
          <h2 className="text-xl font-bold text-gray-900">Admin User</h2>
          <p className="text-sm text-gray-500 mb-6">admin@ktmkitchen.com</p>
          
          <button 
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-2.5 border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg font-semibold transition-colors mt-auto"
          >
            <LogOut size={16} /> Logout
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 flex flex-col bg-gray-50/30">
          <div className="px-6 md:px-8 border-b border-gray-100 bg-white">
            <div className="flex items-center gap-6 overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-4 text-sm font-semibold whitespace-nowrap transition-colors relative ${
                    activeTab === tab.id ? "text-[#1E7B44]" : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  {tab.label}
                  {activeTab === tab.id && (
                    <motion.div 
                      layoutId="active-tab-profile"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#1E7B44] rounded-t-full" 
                    />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="p-6 md:p-8 flex-1 overflow-y-auto">
            {activeTab === "personal" && (
              <form className="space-y-6 max-w-xl">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Full Name</label>
                    <input type="text" defaultValue="Admin User" className="w-full bg-white text-gray-800 p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#1E7B44]/20 focus:border-[#1E7B44] transition-all" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Role</label>
                    <input type="text" defaultValue="Administrator" disabled className="w-full bg-gray-100 text-gray-500 p-2.5 rounded-lg border border-gray-200 cursor-not-allowed" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Email Address</label>
                    <input type="email" defaultValue="admin@ktmkitchen.com" className="w-full bg-white text-gray-800 p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#1E7B44]/20 focus:border-[#1E7B44] transition-all" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Phone Number</label>
                    <input type="text" defaultValue="+971 50 123 4567" className="w-full bg-white text-gray-800 p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#1E7B44]/20 focus:border-[#1E7B44] transition-all" />
                  </div>
                </div>

                <div className="pt-6 border-t border-gray-100 flex justify-end">
                  <button type="button" className="bg-[#1E7B44] hover:bg-green-800 text-white font-semibold px-6 py-2.5 rounded-lg transition-colors shadow-sm">
                    Save Changes
                  </button>
                </div>
              </form>
            )}

            {activeTab !== "personal" && (
              <div className="h-full flex items-center justify-center text-gray-400">
                <p>Content for {tabs.find(t=>t.id===activeTab).label} goes here.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default Profile;
