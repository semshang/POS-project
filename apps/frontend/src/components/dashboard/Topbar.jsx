import React from "react";
import { Search, Bell, Calendar, Menu, ChevronDown } from "lucide-react";
import { useSelector } from "react-redux";
import { useTenant } from "../../context/TenantContext";

const Topbar = ({ onMenuClick }) => {
  const user = useSelector((state) => state.user);
  const { settings: tenant } = useTenant();

  return (
    <header className="flex items-center justify-between py-4 px-6 bg-primary sticky top-0 z-20 shadow-md">
      <div className="flex items-center gap-4">
        {/* Mobile menu button */}
        <button onClick={onMenuClick} className="md:hidden text-white/70 hover:text-white">
          <Menu size={24} />
        </button>
        <div className="flex flex-col">
          <span className="text-body2 text-white/70 font-medium uppercase tracking-wider text-[10px]">Hi,</span>
          <h1 className="text-h2 text-white font-bold leading-tight">
            {user?.name || 'Admin'}
          </h1>
        </div>
      </div>

      <div className="hidden md:flex items-center gap-4">
        {/* Date Selector */}
        <div className="flex items-center gap-2 border border-white/20 rounded-lg px-3 py-2 bg-white/5 cursor-pointer hover:bg-white/10 transition-colors">
          <Calendar size={18} className="text-white/70" />
          <span className="text-sm font-medium text-white">May 14, 2024</span>
          <ChevronDown size={16} className="text-white/50" />
        </div>

        {/* Search Bar */}
        <div className="relative">
          <input
            type="text"
            placeholder="Search anything..."
            className="pl-10 pr-4 py-2 w-64 border border-white/20 rounded-lg bg-white/5 focus:outline-none focus:ring-2 focus:ring-white/30 transition-all text-sm text-white placeholder:text-white/50"
          />
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50" />
        </div>

        {/* Notifications */}
        <button className="relative p-2 rounded-full hover:bg-white/10 transition-colors">
          <Bell size={22} className="text-white" />
          <span className="absolute top-1 right-1 w-4 h-4 bg-danger text-white text-[10px] font-bold rounded-full flex items-center justify-center border border-primary">
            5
          </span>
        </button>

        {/* Top Right Logo */}
        <div className="h-12 w-44 rounded-xl flex items-center justify-center overflow-hidden px-1 ml-2">
          {tenant?.settings?.branding?.logoUrl ? (
            <img src={tenant.settings.branding.logoUrl} alt="Logo" className="w-full h-full object-contain mix-blend-screen scale-[1.7]" />
          ) : (
            <span className="text-white font-bold">{tenant?.name}</span>
          )}
        </div>
      </div>
    </header>
  );
};

export default Topbar;
