import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getOrders } from "../https/index";
import { enqueueSnackbar } from "notistack";
import { useNavigate } from "react-router-dom";
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";

const Orders = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("all");

  useEffect(() => {
    document.title = "POS | Orders";
  }, []);

  const { data: resData, isError, isLoading } = useQuery({
    queryKey: ["orders"],
    queryFn: async () => {
      return await getOrders();
    },
    placeholderData: keepPreviousData
  });

  if (isError) {
    enqueueSnackbar("Something went wrong!", { variant: "error" });
  }

  const orders = resData?.data?.data || [];

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'completed': return 'text-green-600 bg-green-50';
      case 'in progress': return 'text-orange-500 bg-orange-50';
      case 'ready': return 'text-blue-600 bg-blue-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const formatOrderId = (id) => {
    // Just using the last 6 chars of mongo id for display
    return `#ORD-${id.substring(id.length - 6).toUpperCase()}`;
  };

  const formatTime = (dateString) => {
    return new Date(dateString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const tabs = [
    { id: "all", label: "All Orders" },
    { id: "active", label: "Active" },
    { id: "completed", label: "Completed" }
  ];

  const filteredOrders = orders.filter(order => {
    const status = (order.orderStatus || '').toUpperCase();
    if (activeTab === "all") return true;
    if (activeTab === "active") return !['COMPLETED', 'PAID', 'FINISHED', 'CANCELLED', 'CLOSED'].includes(status);
    if (activeTab === "completed") return ['COMPLETED', 'PAID', 'FINISHED', 'CLOSED'].includes(status);
    return true;
  });

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="h-full flex flex-col bg-white rounded-xl shadow-sm border border-gray-100"
    >
      {/* Header Area */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center p-6 border-b border-gray-100 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 tracking-tight">Orders</h1>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
          {/* Tabs */}
          <div className="flex items-center gap-6 border-b md:border-b-0 border-gray-200 w-full md:w-auto overflow-x-auto pb-2 md:pb-0">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`pb-1 text-sm font-semibold whitespace-nowrap transition-colors relative ${
                  activeTab === tab.id ? "text-gray-900" : "text-gray-400 hover:text-gray-600"
                }`}
              >
                {tab.label}
                {activeTab === tab.id && (
                  <motion.div 
                    layoutId="active-tab"
                    className="absolute -bottom-2 md:-bottom-1 left-0 right-0 h-0.5 bg-gray-800 rounded-t-full" 
                  />
                )}
              </button>
            ))}
          </div>
          
          <div className="hidden md:block w-px h-6 bg-gray-200 mx-2"></div>

          {/* Filters & Actions */}
          <div className="flex items-center gap-3 w-full md:w-auto justify-between sm:justify-start">
            <button onClick={() => navigate("/orders/new")} className="bg-[#1E7B44] hover:bg-green-800 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors shadow-sm whitespace-nowrap">
              + New Order
            </button>
          </div>
        </div>
      </div>

      {/* Table Area */}
      <div className="flex-1 overflow-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100 text-xs text-gray-500 font-semibold uppercase tracking-wider">
              <th className="py-4 px-6 font-medium">Order ID</th>
              <th className="py-4 px-6 font-medium">Type</th>
              <th className="py-4 px-6 font-medium">Table / Room</th>
              <th className="py-4 px-6 font-medium">Customer</th>
              <th className="py-4 px-6 font-medium">Amount</th>
              <th className="py-4 px-6 font-medium">Status</th>
              <th className="py-4 px-6 font-medium">Time</th>
              <th className="py-4 px-6 font-medium text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-sm">
            {isLoading ? (
              <tr>
                <td colSpan="8" className="py-8 text-center text-gray-500">Loading orders...</td>
              </tr>
            ) : filteredOrders.length > 0 ? (
              filteredOrders.map((order) => (
                <tr key={order._id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="py-4 px-6 text-gray-900 font-medium">{formatOrderId(order._id)}</td>
                  <td className="py-4 px-6 text-gray-600">{order.orderType || (order.table ? "Table" : "Take Away")}</td>
                  <td className="py-4 px-6 text-gray-600">
                     {order.orderType === 'Take Away' ? 'Take Away' 
                      : order.orderType === 'Delivery' ? 'Delivery' 
                      : order.orderType === 'Room Service' ? `Room: ${order.room?.roomNo || 'N/A'}` 
                      : `Table: ${order.tableNumber || order.table?.tableNo || 'N/A'}`}
                  </td>
                  <td className="py-4 px-6 text-gray-600">{order.customerDetails?.name || "Walk-in Customer"}</td>
                  <td className="py-4 px-6 text-gray-900 font-medium">NPR {order.bills?.totalWithTax}</td>
                  <td className="py-4 px-6">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(order.orderStatus)}`}>
                      {order.orderStatus}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-gray-500">{formatTime(order.orderDate)}</td>
                  <td className="py-4 px-6 text-center">
                    <button onClick={() => navigate(`/orders/${order._id}`)} className="text-[#1E7B44] font-medium hover:underline text-sm">
                      View
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="8" className="py-8 text-center text-gray-500">No orders found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between p-4 md:p-6 border-t border-gray-100 text-sm text-gray-500">
        <div>
          Showing 1 to {orders.length} of {orders.length} orders
        </div>
        <div className="flex items-center gap-1">
          <button className="p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-gray-600 transition-colors">
            <ChevronLeft size={18} />
          </button>
          <button className="w-8 h-8 rounded-lg bg-gray-900 text-white font-medium flex items-center justify-center">1</button>
          <button className="w-8 h-8 rounded-lg text-gray-600 hover:bg-gray-100 font-medium flex items-center justify-center transition-colors">2</button>
          <button className="w-8 h-8 rounded-lg text-gray-600 hover:bg-gray-100 font-medium flex items-center justify-center transition-colors">3</button>
          <button className="p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-gray-600 transition-colors">
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default Orders;
