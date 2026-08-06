import React from "react";
import { Bed, Users, Calendar, LogIn, LogOut, Activity } from "lucide-react";
import { LineChart, Line, ResponsiveContainer } from "recharts";
import Card from "../shared/Card";

const sparklineData = {
  green: [{v: 10}, {v: 25}, {v: 20}, {v: 45}, {v: 30}, {v: 50}, {v: 75}],
  blue: [{v: 15}, {v: 30}, {v: 25}, {v: 40}, {v: 35}, {v: 60}, {v: 55}],
  orange: [{v: 30}, {v: 20}, {v: 40}, {v: 25}, {v: 50}, {v: 45}, {v: 60}],
};

const HotelKPICards = ({ data }) => {
  const formatCurrency = (val) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(val || 0);

  const cards = [
    {
      title: "Available Rooms",
      value: data?.availableRooms || 0,
      change: "Ready for check-in",
      changeColor: "text-green-500",
      icon: <Bed size={20} className="text-green-500" />,
      iconBg: "bg-green-50",
      chartData: sparklineData.green,
      chartColor: "#22c55e",
    },
    {
      title: "Occupied Rooms",
      value: data?.occupiedRooms || 0,
      change: "Currently checked-in",
      changeColor: "text-blue-500",
      icon: <Users size={20} className="text-blue-500" />,
      iconBg: "bg-blue-50",
      chartData: sparklineData.blue,
      chartColor: "#3b82f6",
    },
    {
      title: "Occupancy Rate",
      value: `${data?.occupancyRate || 0}%`,
      change: "Total capacity utilized",
      changeColor: "text-orange-500",
      icon: <Activity size={20} className="text-orange-500" />,
      iconBg: "bg-orange-50",
      chartData: sparklineData.orange,
      chartColor: "#f97316",
    },
    {
      title: "Today's Check-ins",
      value: data?.todaysCheckIns || 0,
      change: "Scheduled for today",
      changeColor: "text-green-500",
      icon: <LogIn size={20} className="text-emerald-500" />,
      iconBg: "bg-emerald-50",
      chartData: sparklineData.green,
      chartColor: "#10b981",
    },
    {
      title: "Today's Check-outs",
      value: data?.todaysCheckOuts || 0,
      change: "Leaving today",
      changeColor: "text-orange-500",
      icon: <LogOut size={20} className="text-orange-500" />,
      iconBg: "bg-orange-50",
      chartData: sparklineData.orange,
      chartColor: "#f97316",
    },
    {
      title: "Total Reservations",
      value: data?.totalReservations || 0,
      change: "System active bookings",
      changeColor: "text-gray-500",
      icon: <Calendar size={20} className="text-purple-500" />,
      iconBg: "bg-purple-50",
      chartData: sparklineData.blue,
      chartColor: "#a855f7",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
      {cards.map((card, idx) => (
        <Card key={`hotel-kpi-${idx}`} className="flex flex-col justify-between p-4 min-h-[160px]">
          <div className="flex items-start gap-3 mb-4">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${card.iconBg} flex-shrink-0`}>
              {card.icon}
            </div>
            <div>
              <p className="text-body2 text-subtext font-medium mb-1">{card.title}</p>
              <h3 className="text-h2 text-text font-bold leading-tight">{card.value}</h3>
            </div>
          </div>
          
          <div className="flex flex-col flex-1 justify-end">
            <p className={`text-[10px] font-medium mb-2 ${card.changeColor}`}>
              {card.change}
            </p>
            <div className="h-10 w-full mt-auto">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={card.chartData}>
                  <Line type="monotone" dataKey="v" stroke={card.chartColor} strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
};

export default HotelKPICards;
