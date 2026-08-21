import React from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { ChevronDown } from "lucide-react";
import Card from "../shared/Card";

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-gray-900 text-white p-3 rounded-lg shadow-xl border border-gray-800 text-sm">
        <p className="text-gray-400 mb-1">{label}</p>
        <p className="font-semibold text-lg">
          {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(payload[0].value)}
        </p>
      </div>
    );
  }
  return null;
};

const SalesChart = ({ data = [], period, setPeriod, totalRevenue = 0 }) => {
  const handlePeriodChange = (e) => {
    setPeriod(e.target.value);
  };

  return (
    <Card className="p-5 h-full flex flex-col">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h2 className="text-h3 font-semibold text-text mb-2">Sales Overview</h2>
          <div className="flex items-center gap-4">
             <div className="flex flex-col">
                <span className="text-[11px] font-bold text-subtext uppercase tracking-wider mb-1">Period Sales</span>
                <span className="text-2xl font-bold text-text">
                  {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(
                    data.reduce((sum, item) => sum + (item.revenue || 0), 0)
                  )}
                </span>
             </div>
          </div>
        </div>
        
        <div className="relative">
          <select
            value={period}
            onChange={handlePeriodChange}
            className="appearance-none flex items-center gap-2 border border-border rounded-lg px-3 py-1.5 pr-8 bg-background cursor-pointer hover:bg-gray-100 transition-colors text-sm font-medium text-text outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="month">This Month</option>
          </select>
          <ChevronDown size={16} className="text-subtext absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      <div className="flex-1 w-full min-h-[200px]">
        {data.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 0, left: 10, bottom: 0 }}>
              <defs>
                <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
              <XAxis 
                dataKey="label" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 11, fill: '#9ca3af' }} 
                dy={10}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 11, fill: '#9ca3af' }}
                tickFormatter={(value) => `₹${value > 1000 ? (value / 1000).toFixed(1) + 'K' : value}`}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area 
                type="monotone" 
                dataKey="revenue" 
                stroke="#10b981" 
                strokeWidth={3}
                fillOpacity={1} 
                fill="url(#colorSales)" 
                activeDot={{ r: 6, fill: '#10b981', stroke: '#fff', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-center justify-center text-subtext text-body2">
            No sales data for this period
          </div>
        )}
      </div>
    </Card>
  );
};

export default SalesChart;
