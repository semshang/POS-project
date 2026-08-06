import React from "react";

const InventoryLowStock = ({ products = [] }) => {
  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 h-full flex flex-col">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold text-gray-800">Inventory Low Stock</h2>
        <button className="text-xs font-medium text-gray-500 border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors">
          View All
        </button>
      </div>

      <div className="overflow-x-auto flex-1">
        {products.length > 0 ? (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-gray-400 border-b border-gray-50">
                <th className="pb-3 font-medium">Item</th>
                <th className="pb-3 font-medium">Category</th>
                <th className="pb-3 font-medium">Stock</th>
                <th className="pb-3 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {products.map((item) => (
                <tr key={item.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors">
                  <td className="py-3 text-gray-700 font-medium">{item.item}</td>
                  <td className="py-3 text-gray-500">{item.category}</td>
                  <td className="py-3 text-gray-700">{item.stock}</td>
                  <td className="py-3 text-right">
                    <span className="px-2.5 py-1 text-[10px] font-bold rounded-md bg-[#FFF3E0] text-[#E67E22] uppercase tracking-wider">
                      {item.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-gray-400 text-sm">
            <p>Inventory tracking</p>
            <p className="text-xs">not currently enabled.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default InventoryLowStock;
