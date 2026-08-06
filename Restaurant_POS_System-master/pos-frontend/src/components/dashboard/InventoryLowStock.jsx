import React from "react";
import Card from "../shared/Card";

const InventoryLowStock = ({ products = [] }) => {
  return (
    <Card className="p-5 h-full flex flex-col">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-h3 font-semibold text-text">Inventory Low Stock</h2>
        <button className="text-xs font-medium text-subtext border border-border px-3 py-1.5 rounded-lg hover:bg-background transition-colors">
          View All
        </button>
      </div>

      <div className="overflow-x-auto flex-1">
        {products.length > 0 ? (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-subtext border-b border-border">
                <th className="pb-3 font-medium">Item</th>
                <th className="pb-3 font-medium">Category</th>
                <th className="pb-3 font-medium">Stock</th>
                <th className="pb-3 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {products.map((item) => (
                <tr key={item.id} className="border-b border-border/50 last:border-0 hover:bg-background transition-colors">
                  <td className="py-3 text-text font-medium">{item.item}</td>
                  <td className="py-3 text-subtext">{item.category}</td>
                  <td className="py-3 text-text">{item.stock}</td>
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
          <div className="flex flex-col items-center justify-center h-full text-subtext text-body2">
            <p>Inventory tracking</p>
            <p className="text-xs">not currently enabled.</p>
          </div>
        )}
      </div>
    </Card>
  );
};

export default InventoryLowStock;
