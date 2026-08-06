import React from "react";
import { Link } from "react-router-dom";

const getStatusStyles = (status) => {
  const normStatus = (status || "").toLowerCase();
  switch (normStatus) {
    case "available":
      return { bg: "bg-[#EAF5ED]", num: "text-gray-900", seats: "text-[#1E7B44]" };
    case "occupied":
      return { bg: "bg-[#E25C52]", num: "text-white", seats: "text-white" };
    case "reserved":
      return { bg: "bg-[#FFD966]", num: "text-gray-900", seats: "text-gray-900" };
    case "cleaning":
      return { bg: "bg-[#F5F5F5]", num: "text-gray-500", seats: "text-gray-500" };
    case "selected":
      return { bg: "bg-[#0A1A14]", num: "text-white", seats: "text-white" };
    default:
      return { bg: "bg-gray-100", num: "text-gray-800", seats: "text-gray-800" };
  }
};

const TableStatus = ({ tables = [] }) => {
  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 h-full flex flex-col">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-lg font-bold text-gray-800">Table Status</h2>
        <Link to="/tables" className="text-xs font-semibold text-gray-500 border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors">
          View All
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-y-4 mb-8">
        <div className="flex items-center gap-2 text-sm text-gray-600 font-medium">
          <div className="w-3 h-3 rounded-full bg-[#1E7B44]"></div>
          Available
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-600 font-medium">
          <div className="w-3 h-3 rounded-full bg-[#E25C52]"></div>
          Occupied
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-600 font-medium">
          <div className="w-3 h-3 rounded-full bg-[#F39C12]"></div>
          Reserved
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-600 font-medium">
          <div className="w-3 h-3 rounded-full bg-[#7F8C8D]"></div>
          Cleaning
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pr-2 scrollbar-hide">
        {tables.length > 0 ? (
          <div className="grid grid-cols-5 gap-x-2 gap-y-4">
            {tables.map((table) => {
              const styles = getStatusStyles(table.status);
              return (
                <div
                  key={table._id}
                  className={`flex flex-col items-center justify-between py-3.5 rounded-full cursor-pointer hover:opacity-90 transition-opacity h-[100px] w-full max-w-[54px] mx-auto ${styles.bg}`}
                >
                  <span className={`text-2xl font-bold mt-0.5 ${styles.num}`}>{table.tableNo}</span>
                  <div className={`flex flex-col items-center leading-[1.1] text-[9px] font-bold uppercase tracking-wide mb-0.5 ${styles.seats}`}>
                    <span>{table.seats}</span>
                    <span>Seats</span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center justify-center h-full text-gray-400 text-sm">
            No tables configured.
          </div>
        )}
      </div>
    </div>
  );
};

export default TableStatus;
