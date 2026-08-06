import React, { useState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";

const TableSelector = ({ tables, isLoading, selectedTable, onSelectTable }) => {
  const navigate = useNavigate();
  const [activeFloor, setActiveFloor] = useState("All");

  const floors = ["All", "Main Floor", "Terrace", "VIP"];

  const getTableColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'available': return 'bg-[#E6F4EA] text-[#1E7B44] border-transparent hover:bg-green-100';
      case 'occupied': return 'bg-[#EA5B5B] text-white border-transparent';
      case 'reserved': return 'bg-[#F2994A] text-white border-transparent';
      case 'billing': return 'bg-[#2F80ED] text-white border-transparent';
      case 'cleaning': return 'bg-[#828282] text-white border-transparent';
      default: return 'bg-gray-100 text-gray-500 border-transparent';
    }
  };

  return (
    <div className="flex-[2] bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col h-full overflow-hidden min-w-[250px]">
      <div className="p-4 border-b border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/dashboard')} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
            <ArrowLeft size={18} className="text-gray-600" />
          </button>
          <h1 className="text-lg font-bold text-gray-800">Tables</h1>
        </div>
      </div>

      <div className="p-4 border-b border-gray-100 overflow-x-auto hide-scrollbar">
        <div className="flex gap-2">
          {floors.map(floor => (
            <button
              key={floor}
              onClick={() => setActiveFloor(floor)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                activeFloor === floor 
                  ? 'bg-gray-900 text-white' 
                  : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
              }`}
            >
              {floor}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="animate-spin text-gray-400" size={32} />
          </div>
        ) : tables.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500 text-sm font-medium">
            No tables found.
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {tables.map(table => (
              <button
                key={table._id}
                onClick={() => onSelectTable(table)}
                className={`aspect-square rounded-xl flex flex-col items-center justify-center transition-all border-2 ${
                  selectedTable?._id === table._id
                    ? 'border-gray-900 shadow-md transform scale-[1.02]' 
                    : getTableColor(table.status)
                }`}
              >
                <span className="text-lg font-bold">{table.tableNo}</span>
                <span className="text-[10px] font-medium opacity-80 mt-1">{table.seats} Seats</span>
              </button>
            ))}
          </div>
        )}
      </div>
      
      <div className="p-4 border-t border-gray-100 grid grid-cols-2 lg:grid-cols-3 gap-y-2 gap-x-1">
        <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#E6F4EA]"></span><span className="text-[11px] text-gray-600 font-medium truncate">Available</span></div>
        <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#EA5B5B]"></span><span className="text-[11px] text-gray-600 font-medium truncate">Occupied</span></div>
        <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#F2994A]"></span><span className="text-[11px] text-gray-600 font-medium truncate">Reserved</span></div>
        <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#2F80ED]"></span><span className="text-[11px] text-gray-600 font-medium truncate">Billing</span></div>
        <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#828282]"></span><span className="text-[11px] text-gray-600 font-medium truncate">Cleaning</span></div>
      </div>
    </div>
  );
};

export default TableSelector;
