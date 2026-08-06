import React from "react";
import { DollarSign, CalendarCheck, Receipt, Users, Grid, TrendingUp } from "lucide-react";
import { LineChart, Line, ResponsiveContainer } from "recharts";
import Card from "../shared/Card";

const sparklineData = {
  green: [{v: 10}, {v: 25}, {v: 20}, {v: 45}, {v: 30}, {v: 50}, {v: 75}],
  orange: [{v: 30}, {v: 20}, {v: 40}, {v: 25}, {v: 50}, {v: 45}, {v: 60}],
  blue: [{v: 15}, {v: 30}, {v: 25}, {v: 40}, {v: 35}, {v: 60}, {v: 55}],
  purple: [{v: 20}, {v: 15}, {v: 35}, {v: 30}, {v: 55}, {v: 45}, {v: 70}],
  brown: [{v: 40}, {v: 30}, {v: 50}, {v: 40}, {v: 70}, {v: 60}, {v: 80}],
};

const KPICards = ({ data }) => {
  const formatCurrency = (val) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(val || 0);

  const cards = [
    {
      title: "Today's Revenue",
      value: formatCurrency(data?.todaysRevenue),
      change: "Real-time",
      changeColor: "text-green-500",
      icon: <DollarSign size={20} className="text-green-500" />,
      iconBg: "bg-green-50",
      chartData: sparklineData.green,
      chartColor: "#22c55e",
    },
    {
      title: "Today's Orders",
      value: data?.todaysOrders || 0,
      change: "Real-time",
      changeColor: "text-green-500",
      icon: <Receipt size={20} className="text-blue-500" />,
      iconBg: "bg-blue-50",
      chartData: sparklineData.blue,
      chartColor: "#3b82f6",
    },
    {
      title: "Today's Customers",
      value: data?.todaysCustomers || 0,
      change: "Real-time",
      changeColor: "text-green-500",
      icon: <Users size={20} className="text-purple-500" />,
      iconBg: "bg-purple-50",
      chartData: sparklineData.purple,
      chartColor: "#a855f7",
    },
    {
      title: "Pending Kitchen Orders",
      value: data?.pendingKitchenOrders || 0,
      change: "In Progress / Pending",
      changeColor: "text-orange-500",
      icon: <CalendarCheck size={20} className="text-orange-500" />,
      iconBg: "bg-orange-50",
      chartData: sparklineData.orange,
      chartColor: "#f97316",
    },
    {
      title: "Active Tables",
      value: data?.activeTables || 0,
      change: "Currently occupied",
      changeColor: "text-emerald-500",
      icon: <Grid size={20} className="text-emerald-500" />,
      iconBg: "bg-emerald-50",
      chartData: sparklineData.green,
      chartColor: "#10b981",
    },
    {
      title: "Total Products",
      value: data?.totalProducts || 0,
      change: `Across ${data?.totalCategories || 0} categories`,
      changeColor: "text-gray-500",
      icon: <TrendingUp size={20} className="text-amber-700" />,
      iconBg: "bg-amber-50",
      chartData: sparklineData.brown,
      chartColor: "#b45309",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
      {cards.map((card, idx) => (
        <Card key={idx} className="flex flex-col justify-between p-4 min-h-[160px]">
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
                  <Line 
                    type="monotone" 
                    dataKey="v" 
                    stroke={card.chartColor} 
                    strokeWidth={2} 
                    dot={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
};

export default KPICards;
