import React, { useEffect, useState } from "react";
import { usePermission } from "../hooks/usePermission";
import { motion } from "framer-motion";
import { ArrowLeft, User, MapPin } from "lucide-react";
import MenuContainer from "../components/menu/MenuContainer";
import CustomerInfo from "../components/menu/CustomerInfo";
import CartInfo from "../components/menu/CartInfo";
import Bill from "../components/menu/Bill";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

const Menu = () => {
  const { hasRole, hasPermission } = usePermission();
  const navigate = useNavigate();
  const customerData = useSelector((state) => state.customer);
  const cartData = useSelector((state) => state.cart);
  const [activeTab, setActiveTab] = useState("menu");

  useEffect(() => {
    document.title = "POS | Menu";
  }, []);

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col md:flex-row h-full w-full gap-4 relative"
    >
      {/* Mobile Tab Selector */}
      <div className="flex md:hidden w-full bg-white border-b border-gray-100 rounded-xl shadow-sm z-20">
        <button
          onClick={() => setActiveTab("menu")}
          className={`flex-1 py-3 text-center font-bold text-sm ${
            activeTab === "menu" ? "text-[#1E7B44] border-b-2 border-[#1E7B44]" : "text-gray-500"
          }`}
        >
          Menu
        </button>
        <button
          onClick={() => setActiveTab("cart")}
          className={`flex-1 py-3 text-center font-bold text-sm ${
            activeTab === "cart" ? "text-[#1E7B44] border-b-2 border-[#1E7B44]" : "text-gray-500"
          }`}
        >
          Cart ({cartData?.items?.length || 0})
        </button>
      </div>

      {/* Left Div */}
      <div className={`flex-[3] w-full flex flex-col ${activeTab === "menu" ? "block" : "hidden md:flex"}`}>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => navigate(-1)}
              className="p-2 bg-gray-100 hover:bg-gray-200 rounded-full transition-colors"
            >
              <ArrowLeft size={20} className="text-gray-700" />
            </button>
            <h1 className="text-xl font-bold text-gray-800 tracking-tight">
              Menu
            </h1>
          </div>
          
          <div className="flex items-center gap-3 bg-gray-50 px-4 py-2 rounded-lg border border-gray-100">
            <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center text-[#1E7B44]">
               <User size={18} />
            </div>
            <div className="flex flex-col">
              <h1 className="text-sm font-semibold text-gray-800 leading-tight">
                {customerData.customerName || "Walk-in Customer"}
              </h1>
              <p className="text-xs text-gray-500 font-medium flex items-center gap-1">
                <MapPin size={10} /> Table: {customerData.table?.tableNo || "N/A"}
              </p>
            </div>
          </div>
        </div>

        <div className="flex-1 bg-white rounded-xl shadow-sm border border-gray-100 overflow-y-auto">
          <MenuContainer />
        </div>
      </div>

      {/* Right Div */}
      <div className={`flex-[1] min-w-[320px] bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col h-full overflow-hidden ${activeTab === "cart" ? "block" : "hidden md:flex"}`}>
        <CustomerInfo />
        <div className="h-px bg-gray-100 w-full" />
        <CartInfo />
        <div className="h-px bg-gray-100 w-full" />
        <Bill />
      </div>
    </motion.div>
  );
};

export default Menu;
