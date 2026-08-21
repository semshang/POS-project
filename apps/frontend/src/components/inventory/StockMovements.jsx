import React, { useState } from "react";
import { usePermission } from "../../hooks/usePermission";
import { Search, Loader2, ArrowUpRight, ArrowDownRight, AlertCircle, FileWarning } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getStockMovements } from "../../https";

const StockMovements = () => {
  const { hasRole, hasPermission } = usePermission();
  const [searchQuery, setSearchQuery] = useState("");
  const { data: movementsData, isLoading } = useQuery({ queryKey: ["stockMovements"], queryFn: () => getStockMovements() });
  const movements = movementsData?.data?.data || [];

  const filtered = movements.filter(m => m.product?.name?.toLowerCase().includes(searchQuery.toLowerCase()) || m.type.toLowerCase().includes(searchQuery.toLowerCase()));

  const getTypeIcon = (type) => {
    switch (type) {
      case "IN": return <ArrowDownRight size={18} className="text-green-500" />;
      case "OUT": return <ArrowUpRight size={18} className="text-blue-500" />;
      case "DAMAGE": return <AlertCircle size={18} className="text-orange-500" />;
      case "EXPIRED": return <FileWarning size={18} className="text-red-500" />;
      default: return <ArrowUpRight size={18} className="text-gray-500" />;
    }
  };

  const getTypeStyle = (type) => {
    switch (type) {
      case "IN": return "bg-green-100 text-green-800";
      case "OUT": return "bg-blue-100 text-blue-800";
      case "DAMAGE": return "bg-orange-100 text-orange-800";
      case "EXPIRED": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="h-full flex flex-col p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-gray-800">Stock Movements</h2>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
          <input type="text" placeholder="Search product or type..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#1E7B44]" />
        </div>
      </div>

      <div className="flex-1 bg-white border border-gray-100 rounded-xl shadow-sm overflow-auto">
        {isLoading ? (
          <div className="flex justify-center p-8"><Loader2 className="animate-spin text-gray-400" /></div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-50 sticky top-0 z-10">
              <tr className="text-xs font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-100">
                <th className="py-4 px-6">Date / Time</th>
                <th className="py-4 px-6">Product</th>
                <th className="py-4 px-6">Type</th>
                <th className="py-4 px-6 font-bold">Quantity</th>
                <th className="py-4 px-6">Notes / Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {filtered.map((m) => (
                <tr key={m._id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="py-4 px-6 text-gray-600">
                    <p className="font-semibold text-gray-800">{new Date(m.date).toLocaleDateString()}</p>
                    <p className="text-xs">{new Date(m.date).toLocaleTimeString()}</p>
                  </td>
                  <td className="py-4 px-6 font-bold text-gray-800">{m.product?.name || "Unknown Product"}</td>
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-2">
                      {getTypeIcon(m.type)}
                      <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${getTypeStyle(m.type)}`}>{m.type}</span>
                    </div>
                  </td>
                  <td className="py-4 px-6 font-black text-gray-900 text-lg">
                    {m.type === "IN" ? "+" : "-"}{m.quantity}
                  </td>
                  <td className="py-4 px-6 text-gray-500 text-xs max-w-[250px] truncate" title={m.notes}>
                    {m.notes || m.referenceId || "-"}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan="5" className="text-center py-8 text-gray-500">No stock movements found.</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default StockMovements;
