import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Search, Edit, Trash2 } from "lucide-react";

const Staff = () => {
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    document.title = "POS | Staff";
  }, []);

  // Mock data based on the screenshot (general structure)
  const staffMembers = [
    { id: 1, name: "Alice Johnson", role: "Manager", shift: "Morning", status: "Active", joined: "Jan 12, 2023" },
    { id: 2, name: "Bob Smith", role: "Chef", shift: "Evening", status: "Active", joined: "Mar 05, 2023" },
    { id: 3, name: "Charlie Davis", role: "Waiter", shift: "Morning", status: "Active", joined: "Jun 20, 2023" },
    { id: 4, name: "Diana Prince", role: "Cashier", shift: "Evening", status: "Inactive", joined: "Aug 15, 2023" },
  ];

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
        <h1 className="text-2xl font-bold text-gray-800 tracking-tight">Staff</h1>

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
          <button className="bg-[#1E7B44] hover:bg-green-800 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors shadow-sm whitespace-nowrap w-full sm:w-auto">
            + Add Staff
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100 text-xs text-gray-500 font-semibold uppercase tracking-wider">
              <th className="py-4 px-6 font-medium">Name</th>
              <th className="py-4 px-6 font-medium">Role</th>
              <th className="py-4 px-6 font-medium">Shift</th>
              <th className="py-4 px-6 font-medium">Status</th>
              <th className="py-4 px-6 font-medium text-right">Join Date</th>
              <th className="py-4 px-6 font-medium text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-sm">
            {filteredStaff.length > 0 ? (
              filteredStaff.map((s) => (
                <tr key={s.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-gray-100 flex flex-shrink-0 items-center justify-center text-[#1E7B44] font-bold">
                        {s.name.charAt(0)}
                      </div>
                      <span className="font-semibold text-gray-900">{s.name}</span>
                    </div>
                  </td>
                  <td className="py-4 px-6 text-gray-600 font-medium">{s.role}</td>
                  <td className="py-4 px-6 text-gray-600">{s.shift}</td>
                  <td className="py-4 px-6">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${s.status === 'Active' ? 'text-green-600 bg-green-50' : 'text-gray-500 bg-gray-100'}`}>
                      {s.status}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right text-gray-500">{s.joined}</td>
                  <td className="py-4 px-6">
                    <div className="flex items-center justify-center gap-3">
                      <button className="text-gray-400 hover:text-[#1E7B44] transition-colors p-1">
                        <Edit size={16} />
                      </button>
                      <button className="text-gray-400 hover:text-red-500 transition-colors p-1">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" className="py-8 text-center text-gray-500">No staff found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
};

export default Staff;
