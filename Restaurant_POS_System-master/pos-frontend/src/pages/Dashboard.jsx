import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { getDashboardSummary } from "../https/index";
import KPICards from "../components/dashboard/KPICards";
import HotelKPICards from "../components/dashboard/HotelKPICards";
import TableStatus from "../components/dashboard/TableStatus";
import PopularItems from "../components/dashboard/PopularItems";
import RecentOrdersWidget from "../components/dashboard/RecentOrdersWidget";
import SalesChart from "../components/dashboard/SalesChart";
import InventoryLowStock from "../components/dashboard/InventoryLowStock";
import QuickActions from "../components/dashboard/QuickActions";
import { Loader2 } from "lucide-react";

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

  useEffect(() => {
    document.title = "POS | Admin Dashboard";
  }, []);

  const { data: resData, isLoading, isError } = useQuery({
    queryKey: ["dashboardSummary", period],
    queryFn: () => getDashboardSummary(period),
  });

  const dashboardData = resData?.data?.data;

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="animate-spin text-[#0B3B2E]" size={48} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-red-500">
        <p className="text-xl font-bold">Failed to load dashboard data</p>
        <p className="text-sm">Please try again later.</p>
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
      <motion.div variants={itemVariants}>
        <KPICards data={dashboardData?.kpis} />
      </motion.div>
      <motion.div variants={itemVariants}>
        <HotelKPICards data={dashboardData?.hotelStats} />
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
