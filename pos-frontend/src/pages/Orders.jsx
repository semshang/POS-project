import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getOrders } from "../https/index";
import { enqueueSnackbar } from "notistack";
import { useNavigate } from "react-router-dom";
import { Clock, User, ChevronRight, AlertTriangle } from "lucide-react";
import Card from "../components/shared/Card";
import Button from "../components/shared/Button";

const Orders = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("active");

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
    // Note: Mobile falls back to success color if it doesn't match a known status.
    // 'In Progress' is a frontend status that doesn't exist in mobile mapping, so it falls back to success.
    switch (status?.toLowerCase()) {
      case 'completed':
      case 'paid': return 'text-success bg-successBg';
      case 'preparing':
      case 'accepted': 
      case 'in progress': return 'text-warning bg-warningBg';
      case 'ready':
      case 'served':
      case 'hold': return 'text-info bg-[#EBF5FF]'; // Using light blue for info background
      case 'cancelled': return 'text-danger bg-[#FFEEEE]';
      default: return 'text-success bg-successBg';
    }
  };

  const tabs = [
    { id: "active", label: "Active" },
    { id: "completed", label: "Completed" },
    { id: "all", label: "All" }
  ];

  const filteredOrders = orders.filter(order => {
    const status = (order.orderStatus || 'New').toUpperCase();
    if (activeTab === "all") return true;
    if (activeTab === "active") return !['COMPLETED', 'PAID', 'FINISHED', 'CANCELLED', 'CLOSED'].includes(status);
    if (activeTab === "completed") return ['COMPLETED', 'PAID', 'FINISHED', 'CLOSED'].includes(status);
    return true;
  });

  const renderOrderCard = (item) => {
    const elapsedMinutes = Math.floor((Date.now() - new Date(item.createdAt || item.orderDate).getTime()) / 60000);
    const isDelayed = elapsedMinutes > 10 && (item.orderStatus === 'New' || !item.orderStatus);

    return (
      <Card 
        key={item._id} 
        className={`p-4 cursor-pointer hover:shadow-md transition-shadow flex flex-col justify-between h-full ${isDelayed ? 'border-danger border' : ''}`}
        onClick={() => navigate(`/orders/${item._id}`)}
      >
        <div className="flex justify-between items-start mb-3">
          <div>
            <h3 className="text-h3 font-bold text-text mb-1">Order #{item._id?.slice(-5).toUpperCase()}</h3>
            <p className={`text-caption flex items-center ${isDelayed ? 'text-danger' : 'text-subtext'}`}>
              {isDelayed ? <AlertTriangle size={12} className="mr-1" /> : <Clock size={12} className="mr-1" />}
              {new Date(item.createdAt || item.orderDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({elapsedMinutes}m)
            </p>
          </div>
          <span className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${getStatusColor(item.orderStatus)}`}>
            {item.orderStatus || 'New'}
          </span>
        </div>

        <div className="h-px bg-border my-3" />

        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center text-body2 font-medium text-text">
            <User size={16} className="text-subtext mr-2" />
            <span className="truncate max-w-[150px]">
              {item.orderType === 'Take Away' ? 'Take Away' 
               : item.orderType === 'Delivery' ? 'Delivery' 
               : item.orderType === 'Room Service' ? `Room: ${item.roomNumber || item.room?.roomNo || 'Deleted'}` 
               : `Table: ${item.tableNumber || item.table?.tableNo || 'Walk-in'}`}
               {` • ${item.customerDetails?.name || 'Guest'}`}
            </span>
          </div>
          <span className="text-body2 text-subtext">{item.items?.length || 0} items</span>
        </div>

        <div className="flex justify-between items-center bg-background p-3 rounded-xl -mx-1 -mb-1">
          <span className="text-h3 font-bold text-primary">Rs. {item.bills?.totalWithTax?.toFixed(2) || '0.00'}</span>
          <ChevronRight size={20} className="text-primary" />
        </div>
      </Card>
    );
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="h-full flex flex-col"
    >
      {/* Header Area */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center p-6 bg-white rounded-xl shadow-sm border border-border mb-6 gap-4">
        <div>
          <h1 className="text-h1 font-bold text-text tracking-tight">Orders</h1>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
          {/* Tabs */}
          <div className="flex items-center bg-background rounded-full p-1 w-full md:w-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-6 py-2.5 text-sm font-semibold rounded-full transition-colors ${
                  activeTab === tab.id ? "bg-primary text-white" : "text-text hover:bg-white/50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <Button 
            title="New Order"
            onPress={() => navigate("/orders/new")}
            className="w-full sm:w-auto px-6 whitespace-nowrap shadow-sm"
          />
        </div>
      </div>

      {/* Cards Area */}
      <div className="flex-1 overflow-auto pr-2 pb-6">
        {isLoading ? (
          <div className="flex justify-center items-center h-full text-subtext">Loading orders...</div>
        ) : filteredOrders.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredOrders.map(renderOrderCard)}
          </div>
        ) : (
          <div className="flex justify-center items-center h-full text-subtext flex-col">
            <span className="text-body1 mt-2">No orders found.</span>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default Orders;
