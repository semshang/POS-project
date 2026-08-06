import React, { useState } from "react";
import { Utensils, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const RecentOrdersWidget = ({ orders = [] }) => {
  const [activeTab, setActiveTab] = useState("Recent Orders");
  
  // Format orders to match the UI
  const formattedOrders = orders.slice(0, 5).map(order => ({
    id: `#ORD-${new Date(order.orderDate).toISOString().split('T')[0].replace(/-/g, '')}-${order._id.slice(-3)}`,
    type: "food", 
    location: `Table ${order.table?.tableNo || 'Takeaway'}`,
    amount: new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(order.bills?.totalWithTax || 0),
    status: order.orderStatus,
    raw: order
  }));

  const displayData = formattedOrders;

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 h-full flex flex-col">
      <div className="flex border-b border-gray-100 mb-4 gap-6">
        {["Recent Orders"].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`pb-3 text-sm font-medium transition-colors relative ${
              activeTab === tab ? "text-gray-900" : "text-gray-400 hover:text-gray-600"
            }`}
          >
            {tab}
            {activeTab === tab && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#1E7B44] rounded-t-full"></div>
            )}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto flex-1">
        {displayData.length > 0 ? (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-gray-400 border-b border-gray-50">
                <th className="pb-3 font-medium">Order ID</th>
                <th className="pb-3 font-medium">Type</th>
                <th className="pb-3 font-medium">Table</th>
                <th className="pb-3 font-medium">Amount</th>
                <th className="pb-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {displayData.map((order, index) => (
                <tr key={index} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors">
                  <td className="py-3 text-gray-700 font-medium">{order.id}</td>
                  <td className="py-3">
                    <Utensils size={18} className="text-[#1E7B44]" />
                  </td>
                  <td className="py-3 text-gray-600">{order.location}</td>
                  <td className="py-3 text-gray-700 font-medium">{order.amount}</td>
                  <td className="py-3">
                    <span
                      className={`px-3 py-1 text-xs font-medium rounded-md ${
                        order.status === "Completed" || order.status === "Ready"
                          ? "bg-[#E6F4EA] text-[#1E7B44]"
                          : "bg-[#FFF3E0] text-[#E67E22]"
                      }`}
                    >
                      {order.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
           <div className="flex items-center justify-center h-full text-gray-400 text-sm">
             No recent orders found.
           </div>
        )}
      </div>
      
      <div className="mt-4 pt-2">
        <Link to="/orders" className="flex items-center gap-1 w-max text-sm font-medium text-[#1E7B44] hover:text-[#14532d] transition-colors">
          View All Orders <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
};

export default RecentOrdersWidget;
