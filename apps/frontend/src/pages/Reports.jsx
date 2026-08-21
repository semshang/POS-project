import React, { useState, useEffect } from "react";
import { usePermission } from "../hooks/usePermission";
import { motion } from "framer-motion";
import { Download, TrendingUp, ShoppingBag, CreditCard, PieChart, Loader2, FileText, FileSpreadsheet } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useQuery } from "@tanstack/react-query";
import { getReportsDashboard, exportReportAPI } from "../https";
import { enqueueSnackbar } from "notistack";

const Reports = () => {
  const { hasRole } = usePermission();
  const [activeTab, setActiveTab] = useState("sales");
  const [dateFilter, setDateFilter] = useState("today");
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    document.title = "POS | Reports";
  }, []);

  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ["reports", "dashboard", dateFilter],
    queryFn: () => getReportsDashboard(dateFilter),
  });

  const reports = dashboardData?.data?.data || {};
  const summary = reports.summary || { totalRevenue: 0, totalTaxes: 0, totalOrders: 0, averageOrderValue: 0 };
  const salesTrend = reports.salesTrend || [];

  const handleExport = async (format) => {
    try {
      setIsExporting(true);
      const response = await exportReportAPI(activeTab, format, dateFilter);

      const blob = new Blob([response.data], { type: format === 'csv' ? 'text/csv' : 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Paradise_Inn_${activeTab}_Report_${dateFilter}.${format}`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      enqueueSnackbar(`Successfully exported ${format.toUpperCase()}`, { variant: 'success' });
    } catch (error) {
      console.error(error);
      enqueueSnackbar("Failed to export report", { variant: "error" });
    } finally {
      setIsExporting(false);
    }
  };

  const tabs = [
    { id: "sales", label: "Sales" },
    // { id: "items", label: "Items" }, // To be implemented fully
    // { id: "staff", label: "Staff" }, // To be implemented fully
    // { id: "tax", label: "Tax" } // To be implemented fully
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="h-full flex flex-col bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden"
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center p-6 border-b border-gray-100 gap-4 bg-white">
        <h1 className="text-2xl font-bold text-gray-800 tracking-tight">Reports</h1>

        <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
          <select
            className="text-sm text-gray-600 bg-white border border-gray-200 rounded-lg px-3 py-2 outline-none focus:border-[#1E7B44] w-full sm:w-auto"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          >
            <option value="today">Today</option>
            <option value="yesterday">Yesterday</option>
            <option value="last7">Last 7 Days</option>
            <option value="last30">Last 30 Days</option>
            <option value="thisMonth">This Month</option>
            <option value="lastMonth">Last Month</option>
            <option value="thisYear">This Year</option>
          </select>

          <div className="flex gap-2 w-full sm:w-auto">
            <button
              onClick={() => handleExport('pdf')}
              disabled={isExporting || isLoading}
              className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-sm font-semibold px-4 py-2 rounded-lg transition-colors flex items-center gap-2 justify-center flex-1 sm:flex-none disabled:opacity-50"
            >
              {isExporting ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />}
              PDF
            </button>
            <button
              onClick={() => handleExport('csv')}
              disabled={isExporting || isLoading}
              className="bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 text-sm font-semibold px-4 py-2 rounded-lg transition-colors flex items-center gap-2 justify-center flex-1 sm:flex-none disabled:opacity-50"
            >
              {isExporting ? <Loader2 size={16} className="animate-spin" /> : <FileSpreadsheet size={16} />}
              CSV
            </button>
          </div>
        </div>
      </div>

      <div className="px-6 border-b border-gray-100 bg-white">
        <div className="flex items-center gap-6 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-4 text-sm font-semibold whitespace-nowrap transition-colors relative ${activeTab === tab.id ? "text-[#1E7B44]" : "text-gray-500 hover:text-gray-700"
                }`}
            >
              {tab.label}
              {activeTab === tab.id && (
                <motion.div
                  layoutId="active-tab-reports"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#1E7B44] rounded-t-full"
                />
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 bg-gray-50/50 space-y-6">

        {isLoading ? (
          <div className="flex justify-center items-center h-40">
            <Loader2 className="animate-spin text-[#1E7B44]" size={32} />
          </div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-green-50 flex items-center justify-center text-[#1E7B44]">
                  <TrendingUp size={24} />
                </div>
                <div>
                  <p className="text-sm text-gray-500 font-medium">Total Revenue</p>
                  <p className="text-xl font-bold text-gray-900">NPR {summary.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                </div>
              </div>
              <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
                  <ShoppingBag size={24} />
                </div>
                <div>
                  <p className="text-sm text-gray-500 font-medium">Total Orders</p>
                  <p className="text-xl font-bold text-gray-900">{summary.totalOrders}</p>
                </div>
              </div>
              <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-orange-50 flex items-center justify-center text-orange-600">
                  <CreditCard size={24} />
                </div>
                <div>
                  <p className="text-sm text-gray-500 font-medium">Avg Order Value</p>
                  <p className="text-xl font-bold text-gray-900">NPR {summary.averageOrderValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                </div>
              </div>
              <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-purple-50 flex items-center justify-center text-purple-600">
                  <PieChart size={24} />
                </div>
                <div>
                  <p className="text-sm text-gray-500 font-medium">Total Tax</p>
                  <p className="text-xl font-bold text-gray-900">NPR {summary.totalTaxes.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                </div>
              </div>
            </div>

            {/* Chart */}
            {salesTrend.length > 0 && (
              <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm h-[350px]">
                <h2 className="text-base font-bold text-gray-800 mb-6">Sales Trend</h2>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={salesTrend} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorCurrent" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#1E7B44" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#1E7B44" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#888' }} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#888' }} />
                    <Tooltip
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      formatter={(value) => [`NPR ${value}`, 'Revenue']}
                    />
                    <Area type="monotone" dataKey="value" stroke="#1E7B44" strokeWidth={3} fillOpacity={1} fill="url(#colorCurrent)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </>
        )}
      </div>
    </motion.div>
  );
};

export default Reports;
