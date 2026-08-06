import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Clock, CheckCircle2, Flame, Utensils, AlertTriangle, User, Info, Search, Filter } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { enqueueSnackbar } from "notistack";
import { useSelector } from "react-redux";
import { getOrders, updateOrder } from "../https";

const Kitchen = () => {
  const queryClient = useQueryClient();
  const { user } = useSelector(state => state.user);
  const isManager = user?.role === "Admin" || user?.role === "Owner";

  const [searchQuery, setSearchQuery] = useState("");
  const [filterPriority, setFilterPriority] = useState(false);
  const [filterRoom, setFilterRoom] = useState(false);

  useEffect(() => {
    document.title = "POS | Kitchen (KDS)";
  }, []);

  const { data: ordersData, isLoading } = useQuery({ 
    queryKey: ["orders-kds"], 
    queryFn: getOrders,
    refetchInterval: 3000 // Real-time polling
  });

  const updateMutation = useMutation({
    mutationFn: updateOrder,
    onSuccess: () => {
      queryClient.invalidateQueries(["orders-kds"]);
    },
    onError: () => {
      enqueueSnackbar("Failed to update order", { variant: "error" });
    }
  });

  const handleUpdateStatus = (order, newStatus) => {
    updateMutation.mutate({ id: order._id, orderStatus: newStatus });
  };

  const handleTogglePriority = (order) => {
    updateMutation.mutate({ id: order._id, priority: !order.priority });
  };

  const allOrders = ordersData?.data?.data || [];

  // Filter out Completed and Cancelled for the main board unless searched specifically?
  // KDS usually only shows active orders.
  let activeOrders = allOrders.filter(o => !["Completed", "Cancelled"].includes(o.orderStatus));

  if (filterPriority) activeOrders = activeOrders.filter(o => o.priority);
  if (filterRoom) activeOrders = activeOrders.filter(o => o.room);
  
  if (searchQuery) {
    activeOrders = activeOrders.filter(o => 
      o._id.toLowerCase().includes(searchQuery.toLowerCase()) || 
      o.customerDetails?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.table?.tableNo?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }

  // Dashboard Stats
  const todayOrders = allOrders.filter(o => new Date(o.orderDate).toDateString() === new Date().toDateString());
  const pendingCount = activeOrders.filter(o => o.orderStatus === "Pending" || o.orderStatus === "Accepted").length;
  const prepCount = activeOrders.filter(o => o.orderStatus === "Preparing").length;
  const delayedCount = activeOrders.filter(o => o.isDelayed).length;

  // Columns data
  const colPending = activeOrders.filter(o => o.orderStatus === "Pending" || o.orderStatus === "Accepted").sort((a, b) => b.priority - a.priority || new Date(a.orderDate) - new Date(b.orderDate));
  const colPreparing = activeOrders.filter(o => o.orderStatus === "Preparing").sort((a, b) => b.priority - a.priority || new Date(a.orderDate) - new Date(b.orderDate));
  const colReady = activeOrders.filter(o => o.orderStatus === "Ready").sort((a, b) => b.priority - a.priority || new Date(a.orderDate) - new Date(b.orderDate));
  const colServed = activeOrders.filter(o => o.orderStatus === "Served").sort((a, b) => new Date(b.orderDate) - new Date(a.orderDate));

  const OrderCard = ({ order, borderColorClass, colorClass, bgColorClass }) => (
    <motion.div 
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className={`bg-white rounded-xl shadow-sm border ${borderColorClass} p-4 cursor-pointer hover:shadow-md transition-all relative ${order.isDelayed ? "ring-2 ring-red-500 ring-offset-1" : ""}`}
    >
      {order.priority && (
        <div className="absolute -top-2 -right-2 bg-red-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-sm animate-pulse">
          PRIORITY
        </div>
      )}
      <div className="flex justify-between items-start mb-3">
        <div>
          <span className={`text-[10px] font-bold px-2 py-1 rounded-md ${bgColorClass} ${colorClass}`}>
            #{order._id.slice(-6).toUpperCase()}
          </span>
          <h3 className="font-black text-gray-900 mt-2 text-lg">
            {order.room ? `Room ${order.room.roomNo}` : order.table ? `Table ${order.table.tableNo}` : "Take-Away"}
          </h3>
          <p className="text-xs text-gray-500 font-semibold">{order.customerDetails.name}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <div className="flex items-center gap-1.5 text-gray-500 bg-gray-50 px-2 py-1 rounded-md text-[11px] font-bold border border-gray-100">
            <Clock size={12} />
            {new Date(order.orderDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>
          {order.waiterName && (
            <div className="flex items-center gap-1 text-[10px] font-semibold text-gray-400">
              <User size={10} /> {order.waiterName}
            </div>
          )}
        </div>
      </div>
      
      <div className="space-y-1.5 mt-4">
        {order.items.map((item, i) => (
          <div key={i} className="flex justify-between items-center text-sm">
            <div className="flex items-center gap-2 text-gray-700 font-bold">
              <span className="text-[#1E7B44]">{item.quantity}x</span> {item.name}
            </div>
          </div>
        ))}
      </div>

      {order.notes && (
        <div className="mt-3 bg-yellow-50 text-yellow-800 p-2 rounded-lg text-xs font-semibold flex items-start gap-1">
          <Info size={14} className="shrink-0 mt-0.5" />
          <p>{order.notes}</p>
        </div>
      )}
      
      <div className="mt-4 pt-3 border-t border-gray-100 flex flex-wrap gap-2 items-center justify-between">
         {order.orderStatus === "Pending" && (
           <button onClick={() => handleUpdateStatus(order, "Accepted")} className={`w-full text-xs font-bold py-2 rounded-lg bg-orange-100 text-orange-700 hover:bg-orange-200 transition-colors`}>Accept Order</button>
         )}
         {order.orderStatus === "Accepted" && (
           <button onClick={() => handleUpdateStatus(order, "Preparing")} className={`w-full text-xs font-bold py-2 rounded-lg bg-blue-100 text-blue-700 hover:bg-blue-200 transition-colors`}>Start Preparing</button>
         )}
         {order.orderStatus === "Preparing" && (
           <button onClick={() => handleUpdateStatus(order, "Ready")} className={`w-full text-xs font-bold py-2 rounded-lg bg-green-100 text-green-700 hover:bg-green-200 transition-colors`}>Mark Ready</button>
         )}
         {order.orderStatus === "Ready" && (
           <button onClick={() => handleUpdateStatus(order, "Served")} className={`w-full text-xs font-bold py-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors`}>Mark Served</button>
         )}
         {order.orderStatus === "Served" && (
           <button onClick={() => handleUpdateStatus(order, "Completed")} className={`w-full text-xs font-bold py-2 rounded-lg bg-purple-100 text-purple-700 hover:bg-purple-200 transition-colors`}>Complete</button>
         )}
         
         {isManager && (
           <div className="flex gap-2 w-full mt-1">
             <button onClick={() => handleTogglePriority(order)} className={`flex-1 text-[10px] font-bold py-1.5 rounded-md border ${order.priority ? 'bg-red-50 text-red-600 border-red-200' : 'bg-gray-50 text-gray-500 border-gray-200'}`}>
               Toggle Priority
             </button>
             <button onClick={() => { if(window.confirm('Cancel order?')) handleUpdateStatus(order, "Cancelled"); }} className="flex-1 text-[10px] font-bold py-1.5 rounded-md border border-gray-200 bg-gray-50 text-red-500 hover:bg-red-50">
               Cancel
             </button>
           </div>
         )}
      </div>
    </motion.div>
  );

  const OrderColumn = ({ title, count, orders, icon: Icon, colorClass, bgColorClass, borderColorClass }) => (
    <div className={`flex flex-col h-full rounded-xl bg-gray-50/50 border border-gray-100 overflow-hidden`}>
      <div className={`p-4 border-b ${borderColorClass} flex items-center justify-between bg-white sticky top-0 z-10`}>
        <div className="flex items-center gap-2">
          <Icon size={18} className={colorClass} />
          <h2 className={`font-bold text-gray-800`}>{title} <span className="text-gray-400 ml-1 text-sm">({count})</span></h2>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-4 hide-scrollbar">
        <AnimatePresence>
          {orders.map((order) => (
            <OrderCard key={order._id} order={order} borderColorClass={borderColorClass} colorClass={colorClass} bgColorClass={bgColorClass} />
          ))}
        </AnimatePresence>
        {orders.length === 0 && (
          <div className="h-32 flex items-center justify-center text-gray-400 text-sm font-semibold border-2 border-dashed border-gray-200 rounded-xl">
            No orders
          </div>
        )}
      </div>
    </div>
  );

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full flex flex-col p-2 bg-gray-100">
      
      {/* Top Dashboard & Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shrink-0">
        <div className="flex items-center gap-6">
          <div>
            <h1 className="text-xl font-bold text-gray-800 tracking-tight flex items-center gap-2">
              <Flame className="text-[#1E7B44]" /> Kitchen Display
            </h1>
            <p className="text-xs text-gray-500 font-semibold mt-1">Today&apos;s Orders: {todayOrders.length}</p>
          </div>
          <div className="hidden md:flex gap-4 border-l pl-6 border-gray-200">
            <div className="text-center">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Pending</p>
              <p className="text-lg font-black text-orange-500">{pendingCount}</p>
            </div>
            <div className="text-center">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Prep</p>
              <p className="text-lg font-black text-blue-500">{prepCount}</p>
            </div>
            <div className="text-center">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Delayed</p>
              <p className="text-lg font-black text-red-500">{delayedCount}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-48">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={14} />
            <input type="text" placeholder="Search orders..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full pl-8 pr-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs focus:outline-none focus:border-[#1E7B44]" />
          </div>
          <button onClick={() => setFilterPriority(!filterPriority)} className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors ${filterPriority ? 'bg-red-500 text-white shadow-sm' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
            <AlertTriangle size={14} /> Priority
          </button>
          <button onClick={() => setFilterRoom(!filterRoom)} className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors ${filterRoom ? 'bg-[#1E7B44] text-white shadow-sm' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
            <Utensils size={14} /> Room Service
          </button>
        </div>
      </div>

      {/* Kanban Board */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 overflow-hidden pb-2">
        <OrderColumn 
          title="Pending" count={colPending.length} orders={colPending} icon={Clock} 
          colorClass="text-orange-500" bgColorClass="bg-orange-50" borderColorClass="border-orange-200" 
        />
        <OrderColumn 
          title="Preparing" count={colPreparing.length} orders={colPreparing} icon={Flame} 
          colorClass="text-blue-500" bgColorClass="bg-blue-50" borderColorClass="border-blue-200" 
        />
        <OrderColumn 
          title="Ready" count={colReady.length} orders={colReady} icon={Utensils} 
          colorClass="text-green-600" bgColorClass="bg-green-50" borderColorClass="border-green-200" 
        />
        <OrderColumn 
          title="Served" count={colServed.length} orders={colServed} icon={CheckCircle2} 
          colorClass="text-gray-500" bgColorClass="bg-gray-50" borderColorClass="border-gray-200" 
        />
      </div>
      
    </motion.div>
  );
};

export default Kitchen;
