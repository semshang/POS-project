import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Search, Edit, Trash2 } from "lucide-react";

const Customers = () => {
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    document.title = "POS | Customers";
  }, []);

  // Mock data based on the screenshot (general structure)
  const customers = [
    { id: 1, name: "John Doe", phone: "+971 50222131", email: "john@example.com", orders: 15, spent: 45000, lastVisit: "May 14, 2024" },
    { id: 2, name: "Sarah Smith", phone: "+971 50111222", email: "sarah@example.com", orders: 8, spent: 12500, lastVisit: "May 12, 2024" },
    { id: 3, name: "Mike Johnson", phone: "+971 50999888", email: "mike@example.com", orders: 3, spent: 4200, lastVisit: "May 10, 2024" },
    { id: 4, name: "Emily Brown", phone: "+971 50444555", email: "emily@example.com", orders: 22, spent: 85000, lastVisit: "May 09, 2024" },
  ];

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    c.phone.includes(searchQuery)
  );

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="h-full flex flex-col bg-white rounded-xl shadow-sm border border-gray-100 relative"
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center p-6 border-b border-gray-100 gap-4">
        <h1 className="text-2xl font-bold text-gray-800 tracking-tight">Customers</h1>

        <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Search customers..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1E7B44]/20 focus:border-[#1E7B44] transition-all"
            />
          </div>
          <button className="bg-[#1E7B44] hover:bg-green-800 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors shadow-sm whitespace-nowrap w-full sm:w-auto">
            + Add Customer
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100 text-xs text-gray-500 font-semibold uppercase tracking-wider">
              <th className="py-4 px-6 font-medium">Customer Name</th>
              <th className="py-4 px-6 font-medium">Phone Number</th>
              <th className="py-4 px-6 font-medium">Email Address</th>
              <th className="py-4 px-6 font-medium text-center">Total Orders</th>
              <th className="py-4 px-6 font-medium text-right">Total Spent</th>
              <th className="py-4 px-6 font-medium text-right">Last Visit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-sm">
            {filteredCustomers.length > 0 ? (
              filteredCustomers.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-gray-100 flex flex-shrink-0 items-center justify-center text-[#1E7B44] font-bold">
                        {c.name.charAt(0)}
                      </div>
                      <span className="font-semibold text-gray-900">{c.name}</span>
                    </div>
                  </td>
                  <td className="py-4 px-6 text-gray-600">{c.phone}</td>
                  <td className="py-4 px-6 text-gray-600">{c.email}</td>
                  <td className="py-4 px-6 text-center font-medium text-gray-900">{c.orders}</td>
                  <td className="py-4 px-6 text-right font-medium text-[#1E7B44]">NPR {c.spent.toLocaleString()}</td>
                  <td className="py-4 px-6 text-right text-gray-500">{c.lastVisit}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" className="py-8 text-center text-gray-500">No customers found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
};

export default Customers;
