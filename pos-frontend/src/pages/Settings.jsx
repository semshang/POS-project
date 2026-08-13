import React, { useState, useEffect } from "react";
import { usePermission } from "../hooks/usePermission";
import { motion } from "framer-motion";
import { Loader2, Save } from "lucide-react";

const Settings = () => {
  const { hasRole } = usePermission();
  const [activeTab, setActiveTab] = useState("general");

  useEffect(() => {
    document.title = "POS | Settings";
  }, []);

  const tabs = [
    { id: "general", label: "General" },
    { id: "taxes", label: "Taxes & Fees" },
    { id: "payments", label: "Payment Methods" },
    { id: "hardware", label: "Printer & Hardware" },
    { id: "notifications", label: "Notifications" }
  ];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="h-full flex flex-col bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden relative"
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center p-6 border-b border-gray-100 gap-4">
        <h1 className="text-2xl font-bold text-gray-800 tracking-tight">Settings</h1>
      </div>

      <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
        {/* Vertical Tabs Sidebar */}
        <div className="w-full md:w-64 border-r border-gray-100 bg-gray-50/30 overflow-y-auto">
          <div className="flex md:flex-col gap-1 p-4 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex text-left px-4 py-3 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
                  activeTab === tab.id ? "bg-[#1E7B44]/10 text-[#1E7B44]" : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 p-6 md:p-8 overflow-y-auto bg-white">
          <div className="max-w-2xl">
            <h2 className="text-lg font-bold text-gray-800 mb-6 border-b border-gray-100 pb-4">General Settings</h2>
            
            <form className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Restaurant Name</label>
                  <input type="text" defaultValue="The Kathmandu Kitchen" className="w-full bg-gray-50 text-gray-800 p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#1E7B44]/20 focus:border-[#1E7B44] transition-all" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Phone Number</label>
                  <input type="text" defaultValue="+971 50 123 4567" className="w-full bg-gray-50 text-gray-800 p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#1E7B44]/20 focus:border-[#1E7B44] transition-all" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Email Address</label>
                  <input type="email" defaultValue="info@ktmkitchen.com" className="w-full bg-gray-50 text-gray-800 p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#1E7B44]/20 focus:border-[#1E7B44] transition-all" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Currency</label>
                  <select className="w-full bg-gray-50 text-gray-800 p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#1E7B44]/20 focus:border-[#1E7B44] transition-all">
                    <option>NPR - Nepalese Rupee</option>
                    <option>USD - US Dollar</option>
                  </select>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Address</label>
                <textarea rows="3" defaultValue="123 Thamel, Kathmandu, Nepal" className="w-full bg-gray-50 text-gray-800 p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#1E7B44]/20 focus:border-[#1E7B44] transition-all"></textarea>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Timezone</label>
                <select className="w-full bg-gray-50 text-gray-800 p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#1E7B44]/20 focus:border-[#1E7B44] transition-all">
                  <option>Asia/Kathmandu (GMT+05:45)</option>
                  <option>Asia/Dubai (GMT+04:00)</option>
                </select>
              </div>

              <div className="pt-6 border-t border-gray-100 flex justify-end">
                <button type="button" className="bg-[#1E7B44] hover:bg-green-800 text-white font-semibold px-6 py-2.5 rounded-lg transition-colors shadow-sm">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default Settings;
