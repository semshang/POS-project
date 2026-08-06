import React from "react";
import { Utensils } from "lucide-react";

const PopularItems = ({ items = [] }) => {
  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 h-full flex flex-col">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold text-gray-800">Popular Items</h2>
        <button className="text-xs font-medium text-gray-500 border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors">
          View All
        </button>
      </div>

      <div className="flex flex-col gap-4 mt-2 overflow-y-auto pr-2 scrollbar-hide flex-1">
        {items.length > 0 ? (
          items.map((item, index) => (
            <div key={item._id || index} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400">
                  <Utensils size={20} />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-gray-800 leading-tight mb-1">
                    {item.name}
                  </h4>
                  <p className="text-xs text-gray-500 font-medium">
                    {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(item.revenue || 0)}
                  </p>
                </div>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-sm font-bold text-[#1E7B44]">{item.quantitySold}</span>
                <span className="text-[10px] text-[#1E7B44]/70">orders</span>
              </div>
            </div>
          ))
        ) : (
          <div className="flex items-center justify-center h-full text-gray-400 text-sm">
            No items sold yet.
          </div>
        )}
      </div>
    </div>
  );
};

export default PopularItems;
