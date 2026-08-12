import React from "react";
import { Package, AlertTriangle, XOctagon, DollarSign, Users, ShoppingCart, Tags } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getInventoryProducts, getSuppliers, getPurchases, getCategories } from "../../https";

const InventoryDashboard = () => {
  const { data: productsData } = useQuery({ queryKey: ["inventory"], queryFn: getInventoryProducts });
  const { data: suppliersData } = useQuery({ queryKey: ["suppliers"], queryFn: getSuppliers });
  const { data: purchasesData } = useQuery({ queryKey: ["purchases"], queryFn: getPurchases });
  const { data: categoriesData } = useQuery({ queryKey: ["categories"], queryFn: getCategories });

  const stats = productsData?.data?.stats || { totalProducts: 0, availableStock: 0, lowStockCount: 0, outOfStockCount: 0, inventoryCost: 0 };
  const suppliersCount = suppliersData?.data?.data?.length || 0;
  const purchasesCount = purchasesData?.data?.data?.length || 0;
  const categoriesCount = categoriesData?.data?.data?.length || 0;

  const kpis = [
    { label: "Total Products", value: stats.totalProducts, icon: <Package size={24} className="text-[#1E7B44]" />, bg: "bg-green-50" },
    { label: "Available Stock", value: stats.availableStock.toFixed(1), icon: <Package size={24} className="text-blue-500" />, bg: "bg-blue-50" },
    { label: "Low Stock Alerts", value: stats.lowStockCount, icon: <AlertTriangle size={24} className="text-orange-500" />, bg: "bg-orange-50" },
    { label: "Out of Stock", value: stats.outOfStockCount, icon: <XOctagon size={24} className="text-red-500" />, bg: "bg-red-50" },
    { label: "Expiring Soon", value: stats.expiringSoonCount || 0, icon: <AlertTriangle size={24} className="text-yellow-500" />, bg: "bg-yellow-50" },
    { label: "Total Categories", value: categoriesCount, icon: <Tags size={24} className="text-purple-500" />, bg: "bg-purple-50" },
    { label: "Total Suppliers", value: suppliersCount, icon: <Users size={24} className="text-indigo-500" />, bg: "bg-indigo-50" },
    { label: "Inventory Value", value: `NPR ${stats.inventoryCost.toLocaleString()}`, icon: <DollarSign size={24} className="text-[#C8A548]" />, bg: "bg-[#C8A548]/10" }
  ];

  return (
    <div className="p-6 h-full overflow-y-auto">
      <h2 className="text-xl font-bold text-gray-800 mb-6">Inventory Dashboard</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {kpis.map((kpi, idx) => (
          <div key={idx} className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className={`p-4 rounded-xl ${kpi.bg}`}>
              {kpi.icon}
            </div>
            <div>
              <p className="text-sm text-gray-500 font-semibold">{kpi.label}</p>
              <h3 className="text-2xl font-black text-gray-800">{kpi.value}</h3>
            </div>
          </div>
        ))}
      </div>
      
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Low Stock Alerts</h3>
          <div className="space-y-3">
            {productsData?.data?.data?.filter(p => p.status === "Low Stock" || p.status === "Out of Stock").slice(0, 5).map(p => (
              <div key={p._id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-semibold text-gray-800">{p.name}</p>
                  <p className="text-xs text-gray-500">SKU: {p.sku}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-gray-900">{p.quantity} {p.unit}</p>
                  <p className={`text-xs font-bold ${p.status === "Out of Stock" ? "text-red-500" : "text-yellow-600"}`}>{p.status}</p>
                </div>
              </div>
            ))}
            {stats.lowStockCount + stats.outOfStockCount === 0 && (
              <p className="text-gray-500 text-sm py-4 text-center">No low stock alerts. Everything is fully stocked!</p>
            )}
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Recent Stock Movements</h3>
          {/* Will populate this or keep it simple */}
          <p className="text-gray-500 text-sm py-4 text-center">Navigate to Stock Movements tab for detailed logs.</p>
        </div>
      </div>
    </div>
  );
};

export default InventoryDashboard;
