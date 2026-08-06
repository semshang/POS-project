import React from "react";
import { ShoppingCart, ShoppingBag, CalendarPlus, UtensilsCrossed, PackagePlus, BarChart3 } from "lucide-react";
import { useNavigate } from "react-router-dom";

const QuickActions = () => {
  const navigate = useNavigate();

  const actions = [
    { label: "New Order", icon: <ShoppingCart size={24} className="text-[#1E7B44]" />, color: "bg-[#E6F4EA]", path: "/orders" },
    { label: "Take Away", icon: <ShoppingBag size={24} className="text-[#1E7B44]" />, color: "bg-[#E6F4EA]", path: "/orders" },
    { label: "New Reservation", icon: <CalendarPlus size={24} className="text-purple-600" />, color: "bg-purple-100", path: "/tables" },
    { label: "Add Menu Item", icon: <UtensilsCrossed size={24} className="text-orange-500" />, color: "bg-orange-100", path: "/admin/menu" },
    { label: "Add Inventory", icon: <PackagePlus size={24} className="text-blue-500" />, color: "bg-blue-100", path: "/inventory" },
    { label: "Reports", icon: <BarChart3 size={24} className="text-[#1E7B44]" />, color: "bg-[#E6F4EA]", path: "/reports" },
  ];

  return (
    <div className="bg-transparent h-full flex flex-col">
      <h2 className="text-lg font-semibold text-gray-800 mb-4 pl-1">Quick Actions</h2>
      
      <div className="grid grid-cols-3 gap-4 flex-1">
        {actions.map((action, idx) => (
          <div
            key={idx}
            onClick={() => navigate(action.path)}
            className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex flex-col items-center justify-center cursor-pointer hover:shadow-md transition-shadow gap-3 text-center"
          >
            <div className="flex items-center justify-center mb-1">
              {React.cloneElement(action.icon, { size: 30 })}
            </div>
            <span className="text-xs font-semibold text-gray-700 leading-tight">{action.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default QuickActions;
