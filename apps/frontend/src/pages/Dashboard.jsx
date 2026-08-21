import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { getDashboardSummary } from "../https/index";
import TableStatus from "../components/dashboard/TableStatus";
import PopularItems from "../components/dashboard/PopularItems";
import RecentOrdersWidget from "../components/dashboard/RecentOrdersWidget";
import SalesChart from "../components/dashboard/SalesChart";
import InventoryLowStock from "../components/dashboard/InventoryLowStock";
import QuickActions from "../components/dashboard/QuickActions";
import { Loader2, Settings, TrendingUp, ClipboardList, BedDouble, PieChart, ArrowUp } from "lucide-react";
import { io } from "socket.io-client";
import { useSelector } from "react-redux";
import Card from "../components/shared/Card";
import { useTenant } from "../context/TenantContext";

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.1 } }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } }
};

const Dashboard = () => {
  const [period, setPeriod] = useState("today");
  const user = useSelector((state) => state.user);
  const { settings: tenant } = useTenant();

  useEffect(() => {
    document.title = "POS | Admin Dashboard";
  }, []);

  const { data: resData, isLoading, isError, refetch } = useQuery({
    queryKey: ["dashboardSummary", period],
    queryFn: () => getDashboardSummary(period),
  });

  useEffect(() => {
    if (!user?._id) return;

    // Use backend URL from env, or a relative fallback
    const token = localStorage.getItem("paradise_inn_token");
    const socket = io(import.meta.env.VITE_BACKEND_URL, {
      withCredentials: true,
      auth: { token },
    });

    socket.on("connect", () => {
      console.log("Connected to Socket.IO server securely.");
    });

    socket.on("connect_error", (err) => {
      console.error("Socket connection error:", err.message);
    });

    socket.on('newOrder', refetch);
    socket.on('orderUpdated', refetch);
    socket.on('roomUpdated', refetch);
    socket.on('reservationUpdated', refetch);

    return () => {
      socket.off('newOrder', refetch);
      socket.off('orderUpdated', refetch);
      socket.off('roomUpdated', refetch);
      socket.off('reservationUpdated', refetch);
      socket.disconnect();
    };
  }, [user, refetch]);

  const dashboardData = resData?.data?.data;

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={48} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-danger">
        <p className="text-h3 font-bold mb-2">Failed to load dashboard data</p>
        <p className="text-body2 text-subtext">Please try again later.</p>
      </div>
    );
  }

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="h-full flex flex-col"
    >
      {/* Dark Header Section */}
      <div className="bg-primary -mx-6 -mt-6 px-8 pt-6 pb-10 rounded-b-[32px] relative z-10 mb-[-24px]">
        <div className="flex justify-between items-center relative z-20">
          <div>
            <div className="flex items-center gap-2 mb-1 mt-4">
              <p className="text-white text-body1 font-medium">Hi,</p>
            </div>
            <h1 className="text-white text-h1">{user?.name || 'Resort Admin'}</h1>
          </div>
          <div>
            {tenant?.settings?.branding?.logoUrl && (
              <img src={tenant.settings.branding.logoUrl} alt="Logo" className="h-[110px] object-contain scale-[1.5] transform translate-x-2" />
            )}
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 xl:gap-6 mb-6 relative z-20 px-2">
        <Card className="flex items-start p-4 h-[105px] shadow-sm">
          <div className="w-11 h-11 rounded-full flex items-center justify-center bg-successBg flex-shrink-0 mr-4">
            <span className="text-success font-bold" style={{ fontSize: 22, lineHeight: 1 }}>रू</span>
          </div>
          <div className="flex-1">
            <p className="text-body2 text-text font-semibold mb-1">Today's Sales</p>
            <h3 className="text-[22px] text-text font-bold leading-tight mb-2">
              NPR {dashboardData?.kpis?.todaysRevenue?.toLocaleString() || '0'}
            </h3>
            <div className="flex items-center">
              <ArrowUp size={12} className="text-success mr-1" />
              <p className="text-caption font-semibold text-success">0% from yesterday</p>
            </div>
          </div>
        </Card>

        <Card className="flex items-start p-4 h-[105px] shadow-sm">
          <div className="w-11 h-11 rounded-full flex items-center justify-center bg-successBg flex-shrink-0 mr-4">
            <ClipboardList size={22} className="text-success" />
          </div>
          <div className="flex-1">
            <p className="text-body2 text-text font-semibold mb-1">Orders</p>
            <h3 className="text-[22px] text-text font-bold leading-tight mb-2">
              {dashboardData?.kpis?.todaysOrders || 0}
            </h3>
            <p className="text-caption font-semibold text-subtext">Active Orders</p>
          </div>
        </Card>

        <Card className="flex items-start p-4 h-[105px] shadow-sm">
          <div className="w-11 h-11 rounded-full flex items-center justify-center bg-successBg flex-shrink-0 mr-4">
            <BedDouble size={22} className="text-success" />
          </div>
          <div className="flex-1">
            <p className="text-body2 text-text font-semibold mb-1">Rooms</p>
            <h3 className="text-[22px] text-text font-bold leading-tight mb-2">
              {dashboardData?.hotelStats?.occupiedRooms || 0} / {(dashboardData?.hotelStats?.availableRooms || 0) + (dashboardData?.hotelStats?.occupiedRooms || 0)}
            </h3>
            <p className="text-caption font-semibold text-subtext">Total Rooms</p>
          </div>
        </Card>

        <Card className="flex items-start p-4 h-[105px] shadow-sm">
          <div className="w-11 h-11 rounded-full flex items-center justify-center bg-warningBg flex-shrink-0 mr-4">
            <PieChart size={22} className="text-warning" />
          </div>
          <div className="flex-1">
            <p className="text-body2 text-text font-semibold mb-1">Occupancy Rate</p>
            <h3 className="text-[22px] text-text font-bold leading-tight mb-2">
              {dashboardData?.hotelStats?.occupancyRate || 0}%
            </h3>
            <p className="text-caption font-semibold text-success">
              {dashboardData?.hotelStats?.availableRooms || 0} Available, {dashboardData?.hotelStats?.occupiedRooms || 0} Occupied
            </p>
          </div>
        </Card>
      </motion.div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 xl:gap-6 mb-6">
        <motion.div variants={itemVariants} className="xl:col-span-1 h-[480px]">
          <TableStatus tables={dashboardData?.widgets?.tables} />
        </motion.div>
        <motion.div variants={itemVariants} className="xl:col-span-1 h-[480px]">
          <PopularItems items={dashboardData?.widgets?.popularItems} />
        </motion.div>
        <motion.div variants={itemVariants} className="xl:col-span-2 h-[480px]">
          <RecentOrdersWidget orders={dashboardData?.widgets?.recentOrders} />
        </motion.div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 xl:gap-6 pb-6">
        <motion.div variants={itemVariants} className="xl:col-span-2 h-[350px]">
          <SalesChart 
            data={dashboardData?.charts?.sales} 
            period={period} 
            setPeriod={setPeriod} 
            totalRevenue={dashboardData?.kpis?.todaysRevenue} 
          />
        </motion.div>
        <motion.div variants={itemVariants} className="xl:col-span-1 h-[350px]">
          <InventoryLowStock products={dashboardData?.widgets?.lowStockProducts} />
        </motion.div>
        <motion.div variants={itemVariants} className="xl:col-span-1 h-[350px]">
          <QuickActions />
        </motion.div>
      </div>
    </motion.div>
  );
};

export default Dashboard;
