import React, { useState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Card from "../shared/Card";

const TableSelector = ({ tables, isLoading, selectedTable, onSelectTable }) => {
  const navigate = useNavigate();
  const [activeFloor, setActiveFloor] = useState("All");

  const floors = ["All", "Main Floor", "Terrace", "VIP"];

  const getTableColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'available': return 'bg-surface text-text border-border hover:bg-background';
      case 'occupied': return 'bg-danger text-white border-danger';
      case 'reserved': return 'bg-warning text-white border-warning';
      case 'billing': return 'bg-info text-white border-info';
      case 'cleaning': return 'bg-border text-subtext border-border';
      default: return 'bg-background text-subtext border-transparent';
    }
  };

  return (
    <Card className="flex-none w-[25%] lg:w-[20%] min-w-[200px] lg:min-w-[250px] flex flex-col h-full overflow-hidden !p-0">
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/dashboard')} className="p-1.5 hover:bg-background rounded-lg transition-colors">
            <ArrowLeft size={18} className="text-subtext" />
          </button>
          <h1 className="text-h3 font-bold text-text">Tables</h1>
        </div>
      </div>

      <div className="p-4 border-b border-border overflow-x-auto hide-scrollbar bg-background">
        <div className="flex gap-2">
          {floors.map(floor => (
            <button
              key={floor}
              onClick={() => setActiveFloor(floor)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                activeFloor === floor 
                  ? 'bg-primary text-white' 
                  : 'bg-white text-subtext hover:bg-surface border border-border'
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
            <Loader2 className="animate-spin text-primary" size={32} />
          </div>
        ) : tables.length === 0 ? (
          <div className="flex items-center justify-center h-full text-subtext text-sm font-medium">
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
                    ? 'border-primary shadow-md transform scale-[1.02]' 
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
      
      <div className="p-4 border-t border-border bg-background grid grid-cols-2 lg:grid-cols-3 gap-y-2 gap-x-1">
        <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-surface border border-border"></span><span className="text-[11px] text-text font-medium truncate">Available</span></div>
        <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-danger"></span><span className="text-[11px] text-text font-medium truncate">Occupied</span></div>
        <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-warning"></span><span className="text-[11px] text-text font-medium truncate">Reserved</span></div>
        <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-info"></span><span className="text-[11px] text-text font-medium truncate">Billing</span></div>
        <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-border"></span><span className="text-[11px] text-text font-medium truncate">Cleaning</span></div>
      </div>
    </Card>
  );
};

export default TableSelector;
