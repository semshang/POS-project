import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Search, Download, Wallet, CreditCard, Banknote, Landmark } from "lucide-react";

const Payments = () => {
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    document.title = "POS | Payments";
  }, []);

  const tabs = [
    { id: "all", label: "All Payments" },
    { id: "cash", label: "Cash" },
    { id: "card", label: "Card" },
    { id: "esewa", label: "eSewa" },
    { id: "khalti", label: "Khalti" }
  ];

  const payments = [
    { id: 1, date: "May 14, 2024, 10:25 AM", order: "#ORD-0514-001", customer: "John Doe", method: "eSewa", amount: 2891, status: "Completed" },
    { id: 2, date: "May 14, 2024, 10:15 AM", order: "#ORD-0514-002", customer: "Sarah Smith", method: "Card", amount: 1250, status: "Completed" },
    { id: 3, date: "May 14, 2024, 09:50 AM", order: "#ORD-0514-003", customer: "Walk-in", method: "Cash", amount: 450, status: "Completed" },
    { id: 4, date: "May 13, 2024, 08:30 PM", order: "#ORD-0513-045", customer: "Mike Johnson", method: "Khalti", amount: 3200, status: "Completed" },
    { id: 5, date: "May 13, 2024, 08:15 PM", order: "#ORD-0513-044", customer: "Emily Brown", method: "Card", amount: 5500, status: "Failed" },
  ];

  const filteredPayments = payments.filter(p => 
    (activeTab === 'all' || p.method.toLowerCase() === activeTab) &&
    (p.order.toLowerCase().includes(searchQuery.toLowerCase()) || p.customer.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="h-full flex flex-col bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden relative"
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center p-6 border-b border-gray-100 gap-4 bg-white z-10">
        <h1 className="text-2xl font-bold text-gray-800 tracking-tight">Payments</h1>

        <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Search payments..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1E7B44]/20 focus:border-[#1E7B44] transition-all"
            />
          </div>
          <button className="bg-gray-900 hover:bg-gray-800 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors shadow-sm whitespace-nowrap flex items-center gap-2 w-full sm:w-auto justify-center">
            <Download size={16} /> Export
          </button>
        </div>
      </div>

      <div className="px-6 border-b border-gray-100 bg-white z-10">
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
                  layoutId="active-tab-payments"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#1E7B44] rounded-t-full" 
                />
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 bg-gray-50/50 flex flex-col gap-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex flex-col justify-center">
            <div className="flex items-center gap-2 text-gray-500 mb-2">
              <Landmark size={18} />
              <span className="text-sm font-medium">Total Collections</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">NPR 1,24,500</p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex flex-col justify-center">
             <div className="flex items-center gap-2 text-gray-500 mb-2">
              <Banknote size={18} />
              <span className="text-sm font-medium">Cash</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">NPR 45,000</p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex flex-col justify-center">
            <div className="flex items-center gap-2 text-gray-500 mb-2">
              <CreditCard size={18} />
              <span className="text-sm font-medium">Card</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">NPR 50,000</p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex flex-col justify-center">
             <div className="flex items-center gap-2 text-gray-500 mb-2">
              <Wallet size={18} />
              <span className="text-sm font-medium">Digital Wallets</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">NPR 29,500</p>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden flex-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-xs text-gray-500 font-semibold uppercase tracking-wider">
                <th className="py-4 px-6 font-medium">Date & Time</th>
                <th className="py-4 px-6 font-medium">Order ID</th>
                <th className="py-4 px-6 font-medium">Customer</th>
                <th className="py-4 px-6 font-medium">Payment Method</th>
                <th className="py-4 px-6 font-medium text-right">Amount</th>
                <th className="py-4 px-6 font-medium text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {filteredPayments.length > 0 ? (
                filteredPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-4 px-6 text-gray-500">{p.date}</td>
                    <td className="py-4 px-6 font-semibold text-gray-900">{p.order}</td>
                    <td className="py-4 px-6 text-gray-600">{p.customer}</td>
                    <td className="py-4 px-6 font-medium text-gray-700">{p.method}</td>
                    <td className="py-4 px-6 text-right font-semibold text-gray-900">NPR {p.amount.toLocaleString()}</td>
                    <td className="py-4 px-6 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${p.status === 'Completed' ? 'text-green-600 bg-green-50' : 'text-red-500 bg-red-50'}`}>
                        {p.status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-gray-500">No payments found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
};

export default Payments;
