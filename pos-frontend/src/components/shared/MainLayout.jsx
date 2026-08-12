import React, { useState } from "react";
import Sidebar from "../dashboard/Sidebar";
import Topbar from "../dashboard/Topbar";
import { Outlet, useLocation, Link } from "react-router-dom";
import { Home, ClipboardList, LayoutGrid, MenuSquare, MoreHorizontal } from "lucide-react";

const bottomNavItems = [
  { label: "Home", path: "/dashboard", icon: Home },
  { label: "Orders", path: "/orders", icon: ClipboardList },
  { label: "Rooms", path: "/rooms", icon: LayoutGrid },
  { label: "Menu", path: "/menu", icon: MenuSquare },
];

const MainLayout = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden font-inter text-text">
      <Sidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
      
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        <Topbar onMenuClick={() => setIsSidebarOpen(true)} />
        
        {/* Main Content Area (padding bottom for mobile nav) */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 scrollbar-hide pb-24 md:pb-6">
          {children || <Outlet />}
        </main>

        {/* Mobile Bottom Navigation */}
        {/* TODO: gate nav items by permission, see pos-mobile hasAnyPermission */}
        <nav className="md:hidden fixed bottom-0 left-0 w-full bg-bottomNav border-t border-border flex items-center justify-around py-2 px-1 z-40 pb-4">
          {bottomNavItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link 
                key={item.label}
                to={item.path}
                className="flex flex-col items-center justify-center p-2 min-w-[64px]"
              >
                <Icon size={24} className={isActive ? "text-activeIcon" : "text-inactiveIcon"} />
                <span className={`text-[10px] mt-1 font-medium ${isActive ? "text-activeIcon" : "text-inactiveIcon"}`}>
                  {item.label}
                </span>
              </Link>
            );
          })}
          
          <button 
            onClick={() => setIsSidebarOpen(true)}
            className="flex flex-col items-center justify-center p-2 min-w-[64px]"
          >
            <MoreHorizontal size={24} className={isSidebarOpen ? "text-activeIcon" : "text-inactiveIcon"} />
            <span className={`text-[10px] mt-1 font-medium ${isSidebarOpen ? "text-activeIcon" : "text-inactiveIcon"}`}>
              More
            </span>
          </button>
        </nav>
      </div>
    </div>
  );
};

export default MainLayout;
