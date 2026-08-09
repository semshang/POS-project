import React, { useState } from "react";
import { ClipboardList, ArrowRight, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import Card from "../shared/Card";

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
    <Card className="p-5 h-full flex flex-col bg-creamBg rounded-[20px] shadow-sm">
      <div className="flex justify-between items-center mb-5">
        <h3 className="text-h3 font-bold text-text">Recent Orders</h3>
        <Link to="/orders" className="flex items-center text-subtext text-body2 font-medium hover:text-text transition-colors">
          View All <ChevronRight size={16} className="ml-1" />
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto pr-1">
        {displayData.length > 0 ? (
          <div className="flex flex-col">
            {displayData.map((order, index) => {
              const isLast = index === displayData.length - 1;
              let bg = "bg-warningBg";
              let fg = "text-warning";
              if (order.status === 'Completed' || order.status === 'Paid' || order.status === 'Ready') {
                bg = "bg-successBg"; fg = "text-success";
              } else if (order.status === 'Cancelled') {
                bg = "bg-dangerBg"; fg = "text-danger";
              } else if (order.status === 'In Progress' || order.status === 'Preparing') {
                bg = "bg-infoBg"; fg = "text-info";
              }

              return (
                <Link to="/orders" key={index} className={`flex items-center justify-between py-3.5 hover:bg-black/5 transition-colors ${!isLast ? 'border-b border-[#EBE5D9]' : ''}`}>
                  <div className="flex items-center flex-1">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center mr-4 flex-shrink-0 ${bg}`}>
                      <ClipboardList size={20} className={fg} />
                    </div>
                    <div>
                      <p className="text-body1 font-bold text-text mb-0.5">{order.id}</p>
                      <p className="text-body2 text-subtext">{order.location}</p>
                    </div>
                  </div>
                  
                  <div className="flex flex-col items-end">
                    <span className={`px-2.5 py-1 text-[10px] font-bold rounded-md mb-1.5 uppercase ${bg} ${fg}`}>
                      {order.status}
                    </span>
                    <div className="flex items-center">
                      <span className="text-caption font-medium text-subtext">
                        {new Date(order.raw.createdAt || order.raw.orderDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <ChevronRight size={16} className="text-subtext ml-2" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
           <div className="flex items-center justify-center h-full text-gray-400 text-sm">
             No recent orders found.
           </div>
        )}
      </div>
    </Card>

    </Card>
  );
};

export default RecentOrdersWidget;
