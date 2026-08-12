import React, { useState } from "react";
import { ArrowLeft, Loader2, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";

const RoomSelector = ({ rooms, isLoading, selectedRoom, onSelectRoom, onViewOrders }) => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

  const filteredRooms = rooms.filter(room => 
    room.status === "Occupied" && room.roomNo.includes(searchQuery)
  );

  return (
    <div className="flex-none w-[25%] lg:w-[20%] min-w-[200px] lg:min-w-[250px] flex flex-col h-full overflow-hidden bg-white rounded-xl shadow-sm border border-gray-100">
      <div className="p-4 border-b border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/dashboard')} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
            <ArrowLeft size={18} className="text-gray-600" />
          </button>
          <h1 className="text-lg font-bold text-gray-800">Room Service</h1>
        </div>
        {selectedRoom && (
          <button 
            onClick={onViewOrders}
            className="text-xs bg-[#1E7B44] text-white px-3 py-1.5 rounded-lg font-bold shadow-sm hover:bg-green-800 transition-colors"
          >
            Room Orders
          </button>
        )}
      </div>

      <div className="p-4 border-b border-gray-100 bg-gray-50/50">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
          <input 
            type="text" 
            placeholder="Search Occupied Rooms..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#1E7B44] transition-all"
          />
        </div>
      </div>

      <div className="p-4 flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center h-full"><Loader2 className="animate-spin text-gray-400" size={32} /></div>
        ) : filteredRooms.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-4">
            <p className="text-gray-500 text-sm font-medium">No occupied rooms found matching search.</p>
            <p className="text-xs text-gray-400 mt-2">Room Service can only be ordered for checked-in guests.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {filteredRooms.map(room => (
              <button
                key={room._id}
                onClick={() => onSelectRoom(room)}
                className={`p-4 rounded-xl flex flex-col items-center justify-center transition-all border-2 ${
                  selectedRoom?._id === room._id
                    ? 'border-gray-900 bg-gray-50 shadow-md transform scale-[1.02]' 
                    : 'border-gray-100 bg-white hover:border-[#1E7B44]/30'
                }`}
              >
                <span className="text-xl font-bold text-gray-800">{room.roomNo}</span>
                <span className="text-[10px] font-bold text-[#1E7B44] mt-1 bg-[#E6F4EA] px-2 py-0.5 rounded">Occupied</span>
                {room.currentReservation?.guestDetails?.name && (
                  <span className="text-xs text-gray-500 mt-2 truncate w-full text-center">
                    {room.currentReservation.guestDetails.name}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default RoomSelector;
