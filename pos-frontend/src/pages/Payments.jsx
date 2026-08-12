import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Search, Download, Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getPayments } from "../https";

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

  const { data: paymentsData, isLoading, isError } = useQuery({
    queryKey: ["payments"],
    queryFn: getPayments
  });

  const payments = paymentsData?.data?.data || [];

  const filteredPayments = payments.filter(p => 
    (activeTab === 'all' || (p.method && p.method.toLowerCase() === activeTab)) &&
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
        <div className="flex items-center gap-6 overflow-x-auto hide-scrollbar">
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
                <motion.div layoutId="paymentTabs" className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#1E7B44]" />
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-auto bg-gray-50/30">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="animate-spin text-[#1E7B44]" size={32} />
          </div>
        ) : isError ? (
          <div className="flex items-center justify-center h-full text-red-500 font-semibold">
            Failed to load payments data.
          </div>
        ) : (
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead className="bg-white sticky top-0 z-20 shadow-sm">
              <tr className="border-b border-gray-100 text-xs text-gray-500 font-semibold uppercase tracking-wider">
                <th className="py-4 px-6 font-medium">Date & Time</th>
                <th className="py-4 px-6 font-medium">Order ID</th>
                <th className="py-4 px-6 font-medium">Customer</th>
                <th className="py-4 px-6 font-medium">Method</th>
                <th className="py-4 px-6 font-medium">Amount</th>
                <th className="py-4 px-6 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody className="text-sm divide-y divide-gray-50 bg-white">
              {filteredPayments.map((payment) => (
                <tr key={payment._id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="py-4 px-6 text-gray-600">
                    {new Date(payment.date).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })}
                  </td>
                  <td className="py-4 px-6 font-semibold text-gray-800">{payment.order}</td>
                  <td className="py-4 px-6 text-gray-600">{payment.customer}</td>
                  <td className="py-4 px-6">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-gray-100 text-gray-700">
                      {payment.method}
                    </span>
                  </td>
                  <td className="py-4 px-6 font-semibold text-gray-800">NPR {payment.amount}</td>
                  <td className="py-4 px-6 text-right">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider transition-colors ${
                      payment.status === "Paid" ? "bg-green-100 text-green-700" :
                      payment.status === "Failed" ? "bg-red-100 text-red-700" :
                      "bg-yellow-100 text-yellow-700"
                    }`}>
                      {payment.status}
                    </span>
                  </td>
                </tr>
              ))}
              {filteredPayments.length === 0 && (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-gray-500 bg-white">
                    No payments found matching your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </motion.div>
  );
};

export default Payments;
