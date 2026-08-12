import { Link } from "react-router-dom";
import Card from "../shared/Card";

const getStatusStyles = (status) => {
  const normStatus = (status || "").toLowerCase();
  switch (normStatus) {
    case "available":
      return { bg: "bg-successBg", num: "text-text", seats: "text-success" };
    case "occupied":
      return { bg: "bg-danger", num: "text-white", seats: "text-white" };
    case "reserved":
      return { bg: "bg-warning", num: "text-text", seats: "text-text" };
    case "cleaning":
      return { bg: "bg-border", num: "text-subtext", seats: "text-subtext" };
    case "selected":
      return { bg: "bg-primaryDark", num: "text-white", seats: "text-white" };
    default:
      return { bg: "bg-background", num: "text-text", seats: "text-text" };
  }
};

const TableStatus = ({ tables = [] }) => {
  return (
    <Card className="p-5 h-full flex flex-col">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-h3 font-bold text-text">Table Status</h2>
        <Link to="/tables" className="text-xs font-semibold text-subtext border border-border px-3 py-1.5 rounded-lg hover:bg-background transition-colors">
          View All
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-y-4 mb-8">
        <div className="flex items-center gap-2 text-body2 text-subtext font-medium">
          <div className="w-3 h-3 rounded-full bg-success"></div>
          Available
        </div>
        <div className="flex items-center gap-2 text-body2 text-subtext font-medium">
          <div className="w-3 h-3 rounded-full bg-danger"></div>
          Occupied
        </div>
        <div className="flex items-center gap-2 text-body2 text-subtext font-medium">
          <div className="w-3 h-3 rounded-full bg-warning"></div>
          Reserved
        </div>
        <div className="flex items-center gap-2 text-body2 text-subtext font-medium">
          <div className="w-3 h-3 rounded-full bg-border"></div>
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
          <div className="flex items-center justify-center h-full text-subtext text-body2">
            No tables configured.
          </div>
        )}
      </div>
    </Card>
  );
};

export default TableStatus;
