import React from "react";
import { ClipboardList, Utensils, BedDouble, Package, BarChart2, Settings, MoreHorizontal } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Card from "../shared/Card";

const QuickActions = () => {
  const navigate = useNavigate();

  const actions = [
    { label: "Orders", icon: <ClipboardList />, path: "/orders" },
    { label: "Menu", icon: <Utensils />, path: "/admin/menu" },
    { label: "Rooms", icon: <BedDouble />, path: "/rooms" },
    { label: "Inventory", icon: <Package />, path: "/inventory" },
    { label: "Reports", icon: <BarChart2 />, path: "/reports" },
    { label: "More", icon: <MoreHorizontal />, path: "/more" },
  ];

  return (
    <Card className="p-5 h-full flex flex-col bg-creamBg rounded-[20px] shadow-sm">
      <h3 className="text-h3 font-bold text-text mb-4">Quick Actions</h3>
      
      <div className="grid grid-cols-3 gap-3">
        {actions.map((action, idx) => (
          <div
            key={idx}
            onClick={() => navigate(action.path)}
            className="flex flex-col items-center cursor-pointer mb-2"
          >
            <Card className="w-[68px] h-[68px] rounded-[20px] flex items-center justify-center mb-2 shadow-md hover:shadow-lg transition-shadow border-0">
              {React.cloneElement(action.icon, { size: 26, className: "text-primary" })}
            </Card>
            <span className="text-[12px] font-semibold text-text leading-tight">{action.label}</span>
          </div>
        ))}
      </div>
    </Card>
  );
};

export default QuickActions;
