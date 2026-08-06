import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import InventoryDashboard from "../components/inventory/InventoryDashboard";
import ProductManagement from "../components/inventory/ProductManagement";
import SupplierManagement from "../components/inventory/SupplierManagement";
import PurchaseManagement from "../components/inventory/PurchaseManagement";
import StockMovements from "../components/inventory/StockMovements";
import InventoryReports from "../components/inventory/InventoryReports";

const Inventory = () => {
  const [activeTab, setActiveTab] = useState("dashboard");

  useEffect(() => {
    document.title = "POS | Inventory Management";
  }, []);

  const tabs = [
    { id: "dashboard", label: "Dashboard" },
    { id: "products", label: "Products" },
    { id: "suppliers", label: "Suppliers" },
    { id: "purchases", label: "Purchase Orders" },
    { id: "movements", label: "Stock Movements" },
    { id: "reports", label: "Reports" }
  ];

  const renderActiveTab = () => {
    switch (activeTab) {
      case "dashboard": return <InventoryDashboard />;
      case "products": return <ProductManagement />;
      case "suppliers": return <SupplierManagement />;
      case "purchases": return <PurchaseManagement />;
      case "movements": return <StockMovements />;
      case "reports": return <InventoryReports />;
      default: return <InventoryDashboard />;
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="h-full flex flex-col bg-white rounded-xl shadow-sm border border-gray-100 relative overflow-hidden"
    >
      {/* Header Area */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center p-6 border-b border-gray-100 gap-4 bg-gray-50/50">
        <h1 className="text-2xl font-bold text-gray-800 tracking-tight">Inventory Management System</h1>
      </div>

      {/* Tabs */}
      <div className="px-6 border-b border-gray-100 bg-gray-50/50">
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
                <motion.div 
                  layoutId="active-tab-inventory"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#1E7B44] rounded-t-full" 
                />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Dynamic Content Area */}
      <div className="flex-1 overflow-hidden bg-gray-50/30 relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="h-full absolute inset-0"
          >
            {renderActiveTab()}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

export default Inventory;
