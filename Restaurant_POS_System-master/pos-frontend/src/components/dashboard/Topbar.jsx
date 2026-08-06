import React from "react";
import { Search, Bell, Calendar, Menu, ChevronDown } from "lucide-react";

const Topbar = ({ onMenuClick }) => {
  return (
    <header className="flex items-center justify-between py-4 px-6 bg-white border-b border-gray-100 sticky top-0 z-20">
      <div className="flex items-center gap-4">
        {/* Mobile menu button */}
        <button onClick={onMenuClick} className="md:hidden text-gray-500 hover:text-gray-700">
          <Menu size={24} />
        </button>
        <h1 className="text-xl md:text-2xl font-semibold text-gray-800 flex items-center gap-2">
          Welcome back, Admin <span className="text-2xl">👋</span>
        </h1>
      </div>

      <div className="hidden md:flex items-center gap-4">
        {/* Date Selector */}
        <div className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2 bg-gray-50 cursor-pointer hover:bg-gray-100 transition-colors">
          <Calendar size={18} className="text-gray-500" />
          <span className="text-sm font-medium text-gray-700">May 14, 2024</span>
          <ChevronDown size={16} className="text-gray-400" />
        </div>

        {/* Search Bar */}
        <div className="relative">
          <input
            type="text"
            placeholder="Search anything..."
            className="pl-4 pr-10 py-2 w-64 border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent transition-all text-sm"
          />
          <Search size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
        </div>

        {/* Notifications */}
        <button className="relative p-2 rounded-full hover:bg-gray-100 transition-colors">
          <Bell size={22} className="text-gray-600" />
          <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white">
            5
          </span>
        </button>

        {/* Top Right Logo / Profile */}
        <div className="h-12 w-44 rounded-xl flex items-center justify-center cursor-pointer shadow-sm ml-2 bg-[#0A1A14] overflow-hidden px-1">
           <img src="/PARADISE INN.png" alt="Paradise Inn Logo" className="w-full h-full object-contain mix-blend-screen scale-[1.7]" />
        </div>
      </div>
    </header>
  );
};

export default Topbar;
