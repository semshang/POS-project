import React from "react";
import { Link, useLocation } from "react-router-dom";
import { 
  Home, 
  ClipboardList, 
  LayoutGrid, 
  MenuSquare, 
  Package, 
  ChefHat, 
  BedDouble, 
  Users, 
  UserCircle, 
  BarChart2, 
  CreditCard, 
  Settings,
  LogOut,
  ChevronDown,
  X,
  CalendarDays,
  ConciergeBell
} from "lucide-react";
import { logout } from "../../https/index";
import store from "../../redux/store";
import { removeUser } from "../../redux/slices/userSlice";
import { useTenant } from "../../context/TenantContext";

const mainNavItems = [
  { label: "Home", path: "/dashboard", icon: Home },
  { label: "Orders", path: "/orders", icon: ClipboardList },
  { label: "Rooms", path: "/rooms", icon: LayoutGrid },
  { label: "Menu", path: "/menu", icon: MenuSquare },
];

const moreNavItems = [
  { label: "Inventory", path: "/inventory", icon: Package },
  { label: "Reports", path: "/reports", icon: BarChart2 },
  { label: "Payments", path: "/payments", icon: CreditCard },
  { label: "Reservations", path: "/reservations", icon: CalendarDays },
  { label: "Staff & Roles", path: "/staff", icon: Users },
  { label: "Tables", path: "/tables", icon: LayoutGrid },
  { label: "Kitchen (KDS)", path: "/kds", icon: ChefHat },
  { label: "Room Service", path: "/room-service", icon: ConciergeBell },
  { label: "Customers", path: "/customers", icon: UserCircle },
  { label: "Settings", path: "/settings", icon: Settings },
];

const Sidebar = ({ isOpen, setIsOpen }) => {
  const location = useLocation();
  const { settings: tenant } = useTenant();

  const renderNavGroup = (items, title) => (
    <div className="mb-6">
      {title && <h3 className="px-4 text-xs font-semibold text-white/40 uppercase tracking-wider mb-2">{title}</h3>}
      <div className="space-y-1">
        {items.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              to={item.path}
              onClick={() => setIsOpen && setIsOpen(false)}
              className={`flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200 ${
                isActive 
                  ? "bg-navBar text-navBarText font-medium" 
                  : "text-white/70 hover:bg-navBar/50 hover:text-white"
              }`}
            >
              <Icon size={20} className={isActive ? "text-navBarText" : ""} />
              <span className="text-sm">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden" 
          onClick={() => setIsOpen(false)}
        />
      )}

      <aside className={`fixed md:sticky top-0 left-0 z-50 w-64 bg-primary text-white flex flex-col h-screen overflow-y-auto scrollbar-hide transition-transform duration-300 ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        {/* Logo */}
        <div className="flex flex-col items-center pt-6 pb-2 relative">
          <button 
            onClick={() => setIsOpen(false)} 
            className="absolute top-4 right-4 md:hidden text-white/50 hover:text-white"
          >
            <X size={20} />
          </button>
          <div className="w-full px-6 h-28 flex items-center justify-center bg-transparent mb-2">
            {tenant?.settings?.branding?.logoUrl ? (
              <img src={tenant.settings.branding.logoUrl} alt="Logo" className="w-full h-full object-contain mix-blend-screen scale-[1.6]" />
            ) : (
              <span className="text-lg font-bold text-white tracking-wider">{tenant?.name || "POS"}</span>
            )}
          </div>
        </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-4">
        {renderNavGroup(mainNavItems, "Main Menu")}
        {renderNavGroup(moreNavItems, "More")}
      </nav>

      {/* Bottom Profile Widget */}
      <div className="px-4 pb-6 mt-4">
        <div className="bg-[#183126] p-4 rounded-xl mb-4 relative overflow-hidden">
           {/* Decorative background image placeholder */}
           <div className="absolute inset-0 opacity-20 bg-gradient-to-b from-transparent to-black/80 pointer-events-none"></div>
           <div className="relative z-10">
              <h4 className="font-semibold text-sm mb-1">{tenant?.name || "System"}</h4>
              <p className="text-[10px] text-white/60">Hospitality. Comfort. Paradise.</p>
           </div>
        </div>
        
        <div className="flex items-center justify-between bg-[#0A1A14] border border-white/10 rounded-xl p-3 cursor-pointer hover:bg-white/5 transition-colors">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#D4AF37] flex items-center justify-center text-[#0A1A14] font-bold">
              A
            </div>
            <div>
              <p className="text-sm font-medium leading-none">Admin</p>
              <p className="text-[11px] text-white/50 mt-1">Administrator</p>
            </div>
          </div>
          <button 
            onClick={async () => {
              try {
                await logout();
              } catch (err) {
                console.log(err);
              }
              localStorage.removeItem("paradise_inn_token");
              store.dispatch(removeUser());
              window.location.href = "/";
            }}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors text-white/50 hover:text-white"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
      </aside>
    </>
  );
};

export default Sidebar;
