import React, { useState, useEffect } from "react";
import { usePermission } from "../hooks/usePermission";
import { motion } from "framer-motion";
import { keepPreviousData, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getTables, addTable, deleteTable } from "../https";
import { enqueueSnackbar } from "notistack";
import { useNavigate } from "react-router-dom";
import { Plus, X, Trash2 } from "lucide-react";

const Tables = () => {
  const { hasRole, hasPermission } = usePermission();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("floor");
  const [selectedTable, setSelectedTable] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ tableNo: "", capacity: "" });

  const addTableMutation = useMutation({
    mutationFn: addTable,
    onSuccess: () => {
      queryClient.invalidateQueries(["tables"]);
      setIsModalOpen(false);
      setFormData({ tableNo: "", capacity: "" });
      enqueueSnackbar("Table added successfully!", { variant: "success" });
    },
    onError: (error) => {
      enqueueSnackbar(error.response?.data?.message || "Error adding table", { variant: "error" });
    }
  });

  const deleteTableMutation = useMutation({
    mutationFn: deleteTable,
    onSuccess: () => {
      queryClient.invalidateQueries(["tables"]);
      setSelectedTable(null);
      enqueueSnackbar("Table deleted successfully!", { variant: "success" });
    },
    onError: (error) => {
      enqueueSnackbar(error.response?.data?.message || "Error deleting table", { variant: "error" });
    }
  });

  const handleAddSubmit = (e) => {
    e.preventDefault();
    addTableMutation.mutate({ tableNo: formData.tableNo, capacity: Number(formData.capacity) });
  };

  useEffect(() => {
    document.title = "POS | Tables";
  }, []);

  const { data: resData, isError } = useQuery({
    queryKey: ["tables"],
    queryFn: async () => {
      return await getTables();
    },
    placeholderData: keepPreviousData,
  });

  if (isError) {
    enqueueSnackbar("Something went wrong!", { variant: "error" });
  }

  const tables = resData?.data?.data || [];

  // Automatically select first table if none selected
  useEffect(() => {
    if (tables.length > 0 && !selectedTable) {
      setSelectedTable(tables[0]);
    }
  }, [tables, selectedTable]);

  const getTableColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'occupied': return 'bg-[#EA5B5B] text-white';
      case 'reserved': return 'bg-[#F2994A] text-white';
      case 'cleaning': return 'bg-[#F2C94C] text-white';
      default: return 'bg-[#E6F4EA] text-[#1E7B44]'; // available
    }
  };

  const getStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case 'occupied': return 'text-[#EA5B5B] bg-red-50';
      case 'reserved': return 'text-[#F2994A] bg-orange-50';
      case 'cleaning': return 'text-[#F2C94C] bg-yellow-50';
      default: return 'text-[#1E7B44] bg-green-50';
    }
  };

  const tabs = [
    { id: "floor", label: "Restaurant Floor" },
    { id: "list", label: "Table List" }
  ];

  const FloorTable = ({ table }) => {
    const isSelected = selectedTable?._id === table._id;
    const isAvailable = table.status?.toLowerCase() === 'available';
    
    return (
      <div 
        onClick={() => setSelectedTable(table)}
        className="flex flex-col items-center justify-center cursor-pointer p-4 transition-transform hover:scale-105"
      >
        <div className="flex flex-col items-center gap-1">
          {/* Top Chairs */}
          <div className="flex gap-2">
            <div className="w-6 h-2 rounded-t-full bg-gray-300"></div>
            <div className="w-6 h-2 rounded-t-full bg-gray-300"></div>
          </div>
          <div className="flex items-center gap-1">
            {/* Left Chair */}
            <div className="w-2 h-6 rounded-l-full bg-gray-300"></div>
            {/* Table Core */}
            <div className={`w-16 h-16 flex items-center justify-center font-bold text-lg rounded-xl shadow-sm transition-all border-2 ${isSelected ? 'border-gray-900 shadow-md transform scale-110' : 'border-transparent'} ${getTableColor(table.status)}`}>
              {table.tableNo < 10 ? `0${table.tableNo}` : table.tableNo}
            </div>
            {/* Right Chair */}
            <div className="w-2 h-6 rounded-r-full bg-gray-300"></div>
          </div>
          {/* Bottom Chairs */}
          <div className="flex gap-2">
            <div className="w-6 h-2 rounded-b-full bg-gray-300"></div>
            <div className="w-6 h-2 rounded-b-full bg-gray-300"></div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="h-full flex flex-col bg-white rounded-xl shadow-sm border border-gray-100"
    >
      {/* Header Area */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-6 border-b border-gray-100 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 tracking-tight">Tables</h1>
        </div>

        {/* Tabs and Actions */}
        <div className="flex items-center gap-6 border-b sm:border-b-0 border-gray-200 w-full sm:w-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-1 text-sm font-semibold transition-colors relative ${
                activeTab === tab.id ? "text-gray-900" : "text-gray-400 hover:text-gray-600"
              }`}
            >
              {tab.label}
              {activeTab === tab.id && (
                <motion.div 
                  layoutId="active-tab-table"
                  className="absolute -bottom-2 sm:-bottom-1 left-0 right-0 h-0.5 bg-gray-800 rounded-t-full" 
                />
              )}
            </button>
          ))}
          {hasPermission("TableManagement", "Create") && (
            <button 
              onClick={() => setIsModalOpen(true)}
              className="ml-4 bg-[#1E7B44] hover:bg-green-800 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors shadow-sm flex items-center gap-2"
            >
              <Plus size={16} /> Add Table
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        
        {/* Left Side: Floor Plan */}
        <div className="flex-[3] p-6 bg-gray-50 flex flex-col overflow-y-auto">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-bold text-gray-800">Restaurant Floor</h2>
          </div>
          
          <div className="flex-1 bg-white rounded-xl border border-gray-200 p-8 relative min-h-[400px]">
            {/* Kitchen Box */}
            <div className="absolute top-8 right-8 w-32 h-24 bg-gray-100 border-2 border-gray-300 border-dashed rounded-lg flex items-center justify-center text-gray-400 font-semibold uppercase tracking-wider text-sm">
              Kitchen
            </div>

            {/* Plants / Decor */}
            <div className="absolute top-1/2 right-8 transform -translate-y-1/2 flex flex-col gap-8">
               <div className="w-6 h-6 bg-green-200 rounded-full border-2 border-green-500 shadow-sm opacity-50"></div>
               <div className="w-6 h-6 bg-green-200 rounded-full border-2 border-green-500 shadow-sm opacity-50"></div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-8">
              {tables.length > 0 ? (
                tables.map(table => <FloorTable key={table._id} table={table} />)
              ) : (
                <p className="col-span-full text-center text-gray-500 py-10">No tables configured.</p>
              )}
            </div>
          </div>

          <div className="mt-6 flex items-center gap-6 justify-center bg-white py-3 rounded-lg border border-gray-200 shadow-sm">
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#E6F4EA]"></span><span className="text-xs text-gray-600 font-medium">Available</span></div>
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#EA5B5B]"></span><span className="text-xs text-gray-600 font-medium">Occupied</span></div>
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#F2994A]"></span><span className="text-xs text-gray-600 font-medium">Reserved</span></div>
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#F2C94C]"></span><span className="text-xs text-gray-600 font-medium">Cleaning</span></div>
          </div>
        </div>

        {/* Right Side: Details Panel */}
        <div className="flex-[1] min-w-[300px] border-l border-gray-100 bg-white flex flex-col h-full p-6 overflow-y-auto">
          {selectedTable ? (
            <>
              <div className="space-y-8">
                <div>
                  <h2 className="text-2xl font-bold text-gray-800 mb-1">Table {selectedTable.tableNo}</h2>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${getStatusBadge(selectedTable.status)}`}>
                    {selectedTable.status?.toUpperCase() || 'AVAILABLE'}
                  </span>
                </div>

                <div className="space-y-5">
                  <div className="flex justify-between items-center border-b border-gray-100 pb-3">
                    <span className="text-gray-500 text-sm font-medium">Capacity</span>
                    <span className="text-gray-900 font-semibold">{selectedTable.capacity} Seats</span>
                  </div>
                  
                  {selectedTable.status?.toLowerCase() !== 'available' && (
                    <>
                      <div className="flex justify-between items-center border-b border-gray-100 pb-3">
                        <span className="text-gray-500 text-sm font-medium">Current Order</span>
                        <span className="text-[#1E7B44] font-semibold">
                          {selectedTable.currentOrder?._id ? `#${selectedTable.currentOrder._id.slice(-5).toUpperCase()}` : (typeof selectedTable.currentOrder === 'string' ? `#${selectedTable.currentOrder.slice(-5).toUpperCase()}` : 'N/A')}
                        </span>
                      </div>
                      {selectedTable.guest && (
                        <div className="flex justify-between items-center border-b border-gray-100 pb-3">
                          <span className="text-gray-500 text-sm font-medium">Guest</span>
                          <span className="text-gray-900 font-semibold">{selectedTable.guest}</span>
                        </div>
                      )}
                      <div className="flex justify-between items-center border-b border-gray-100 pb-3">
                        <span className="text-gray-500 text-sm font-medium">Amount</span>
                        <span className="text-gray-900 font-semibold">Rs. {selectedTable.bill?.toFixed(2) || '0.00'}</span>
                      </div>
                      {selectedTable.occupiedSince && (
                        <div className="flex justify-between items-center border-b border-gray-100 pb-3">
                          <span className="text-gray-500 text-sm font-medium">Started</span>
                          <span className="text-gray-900 font-semibold">{new Date(selectedTable.occupiedSince).toLocaleTimeString()}</span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>

              <div className="pt-4 space-y-3">
                {selectedTable.status?.toLowerCase() === 'available' ? (
                  <button onClick={() => navigate('/orders/new')} className="w-full py-3 bg-[#1E7B44] hover:bg-green-800 text-white font-semibold rounded-xl transition-colors shadow-sm">
                    New Order
                  </button>
                ) : (
                  <button 
                    onClick={() => {
                        const orderId = typeof selectedTable.currentOrder === 'string' ? selectedTable.currentOrder : selectedTable.currentOrder?._id;
                        if (orderId) navigate('/orders');
                    }}
                    className="w-full py-3 bg-[#1E7B44] hover:bg-green-800 text-white font-semibold rounded-xl transition-colors shadow-sm"
                  >
                    Manage Order in Orders Tab
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-gray-400">
              <p>Select a table to view details</p>
            </div>
          )}
        </div>
      </div>

      {/* Add Table Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden"
          >
            <div className="flex justify-between items-center p-6 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-800">Add New Table</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleAddSubmit} className="p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Table Number/Name *</label>
                  <input type="text" required value={formData.tableNo} onChange={e => setFormData({...formData, tableNo: e.target.value})} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1E7B44]/20 focus:border-[#1E7B44]" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Capacity (Seats) *</label>
                  <input type="number" min="1" required value={formData.capacity} onChange={e => setFormData({...formData, capacity: e.target.value})} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1E7B44]/20 focus:border-[#1E7B44]" />
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={addTableMutation.isPending} className="px-4 py-2 bg-[#1E7B44] hover:bg-green-800 text-white rounded-lg font-semibold transition-colors disabled:opacity-50">
                  Add Table
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
};

export default Tables;
