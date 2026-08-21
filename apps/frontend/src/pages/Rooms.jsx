import React, { useState, useEffect } from "react";
import { usePermission } from "../hooks/usePermission";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Edit, Trash2, Plus, Loader2, Key, Users } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getRooms, addRoom, updateRoom, deleteRoom } from "../https";
import { enqueueSnackbar } from "notistack";
import { useSelector } from "react-redux";

const Rooms = () => {
  const { hasRole, hasPermission } = usePermission();
  const queryClient = useQueryClient();
  const { outlet: userOutlet } = useSelector(state => state.user);

  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [roomTypeFilter, setRoomTypeFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const roomsPerPage = 12;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);

  const [formData, setFormData] = useState({
    roomNo: "", type: "Standard", bed: "Queen", capacity: 2, pricePerNight: 2500, status: "Available"
  });

  useEffect(() => { document.title = "POS | Rooms"; }, []);

  const { data: roomsData, isLoading } = useQuery({
    queryKey: ["rooms"],
    queryFn: getRooms
  });

  const rooms = roomsData?.data?.data || [];

  const addRoomMutation = useMutation({
    mutationFn: addRoom,
    onSuccess: () => {
      enqueueSnackbar("Room created successfully", { variant: "success" });
      queryClient.invalidateQueries(["rooms"]);
      setIsModalOpen(false);
    },
    onError: (error) => enqueueSnackbar(error.response?.data?.message || "Failed to create room", { variant: "error" })
  });

  const updateRoomMutation = useMutation({
    mutationFn: updateRoom,
    onSuccess: () => {
      enqueueSnackbar("Room updated successfully", { variant: "success" });
      queryClient.invalidateQueries(["rooms"]);
      setIsModalOpen(false);
    },
    onError: (error) => enqueueSnackbar(error.response?.data?.message || "Failed to update room", { variant: "error" })
  });

  const deleteRoomMutation = useMutation({
    mutationFn: deleteRoom,
    onSuccess: () => {
      enqueueSnackbar("Room deleted", { variant: "success" });
      queryClient.invalidateQueries(["rooms"]);
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingRoom) {
      updateRoomMutation.mutate({ id: editingRoom._id, ...formData });
    } else {
      addRoomMutation.mutate({ ...formData, outlet: userOutlet });
    }
  };

  const openModal = (room = null) => {
    if (room) {
      setEditingRoom(room);
      setFormData({
        roomNo: room.roomNo, type: room.type, bed: room.bed, capacity: room.capacity,
        pricePerNight: room.pricePerNight, status: room.status
      });
    } else {
      setEditingRoom(null);
      setFormData({ roomNo: "", type: "Standard", bed: "Queen", capacity: 2, pricePerNight: 2500, status: "Available" });
    }
    setIsModalOpen(true);
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'occupied': return 'bg-red-500 text-white';
      case 'reserved': return 'bg-orange-500 text-white';
      case 'cleaning': return 'bg-blue-500 text-white';
      case 'maintenance': return 'bg-gray-500 text-white';
      default: return 'bg-[#1E7B44] text-white'; // Available
    }
  };

  const filteredRooms = rooms.filter(room => {
    const matchesTab = activeTab === "all" || room?.status?.toLowerCase() === activeTab;
    const matchesSearch = room?.roomNo?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      room?.type?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = roomTypeFilter === "all" || room?.type?.toLowerCase() === roomTypeFilter.toLowerCase();
    return matchesTab && matchesSearch && matchesType;
  });

  const totalPages = Math.max(1, Math.ceil(filteredRooms.length / roomsPerPage));
  const currentRooms = filteredRooms.slice((currentPage - 1) * roomsPerPage, currentPage * roomsPerPage);

  const tabs = [
    { id: "all", label: "All Rooms" },
    { id: "available", label: "Available" },
    { id: "occupied", label: "Occupied" },
    { id: "reserved", label: "Reserved" },
    { id: "cleaning", label: "Cleaning" }
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="h-full flex flex-col bg-gray-50 p-4 gap-4 overflow-hidden"
    >
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h1 className="text-2xl font-bold text-gray-800 tracking-tight">Room Management</h1>
        <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search rooms..."
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#1E7B44] transition-all"
            />
          </div>
          <div className="relative w-full sm:w-48">
            <select
              value={roomTypeFilter}
              onChange={(e) => { setRoomTypeFilter(e.target.value); setCurrentPage(1); }}
              className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#1E7B44] transition-all cursor-pointer"
            >
              <option value="all">All Room Types</option>
              <option value="standard">Standard</option>
              <option value="deluxe">Deluxe</option>
              <option value="suite">Suite</option>
              <option value="family">Family</option>
            </select>
          </div>
          <button onClick={() => openModal()} className="bg-[#1E7B44] hover:bg-green-800 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors shadow-sm flex items-center gap-2 whitespace-nowrap w-full sm:w-auto">
            <Plus size={16} /> Add Room
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex-1 flex flex-col overflow-hidden">
        <div className="px-6 border-b border-gray-100">
          <div className="flex items-center gap-6 overflow-x-auto hide-scrollbar">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id); setCurrentPage(1); }}
                className={`py-4 text-sm font-semibold whitespace-nowrap transition-colors relative ${activeTab === tab.id ? "text-[#1E7B44]" : "text-gray-500 hover:text-gray-700"}`}
              >
                {tab.label}
                {activeTab === tab.id && <motion.div layoutId="roomTabs" className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#1E7B44] rounded-t-full" />}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {isLoading ? (
            <div className="flex justify-center items-center h-full"><Loader2 className="animate-spin text-gray-400" size={32} /></div>
          ) : filteredRooms.length === 0 ? (
            <div className="flex justify-center items-center h-full text-gray-500">No rooms found.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {currentRooms.map(room => (
                <div key={room._id} className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col hover:shadow-md transition-shadow">
                  <div className={`p-4 flex justify-between items-start ${getStatusColor(room.status)}`}>
                    <div>
                      <h3 className="text-2xl font-black">{room.roomNo}</h3>
                      <p className="text-sm font-medium opacity-90">{room.type} • {room.bed}</p>
                    </div>
                    <span className="bg-white/20 px-2 py-1 rounded text-xs font-bold uppercase">{room.status}</span>
                  </div>
                  <div className="p-4 flex-1 flex flex-col gap-3">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Users size={16} className="text-gray-400" /> Capacity: {room.capacity} Persons
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Key size={16} className="text-gray-400" /> NPR {room.pricePerNight} / night
                    </div>
                    {room.status === "Occupied" && room.currentReservation && (
                      <div className="mt-2 p-3 bg-gray-50 rounded-lg text-sm border border-gray-100">
                        <p className="font-semibold text-gray-800">{room.currentReservation.guestDetails?.name}</p>
                        <p className="text-xs text-gray-500 mt-1">Out: {new Date(room.currentReservation.checkOutDate).toLocaleDateString()}</p>
                      </div>
                    )}
                  </div>
                  <div className="p-3 border-t border-gray-100 flex justify-end gap-2 bg-gray-50">
                    <button onClick={() => openModal(room)} className="p-2 text-gray-500 hover:text-[#1E7B44] hover:bg-green-50 rounded-lg transition-colors">
                      <Edit size={16} />
                    </button>
                    <button onClick={() => deleteRoomMutation.mutate(room._id)} className="p-2 text-gray-500 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pagination Controls */}
        {!isLoading && filteredRooms.length > 0 && (
          <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between bg-white">
            <span className="text-sm text-gray-500 font-medium">
              Showing {(currentPage - 1) * roomsPerPage + 1} to {Math.min(currentPage * roomsPerPage, filteredRooms.length)} of {filteredRooms.length} rooms
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Previous
              </button>
              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
              <div className="p-6 border-b border-gray-100">
                <h2 className="text-xl font-bold text-gray-800">{editingRoom ? "Edit Room" : "Add New Room"}</h2>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Room No</label>
                    <input type="text" required value={formData.roomNo} onChange={e => setFormData({ ...formData, roomNo: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[#1E7B44]" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Price / Night</label>
                    <input type="number" required value={formData.pricePerNight} onChange={e => setFormData({ ...formData, pricePerNight: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[#1E7B44]" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Type</label>
                    <select value={formData.type} onChange={e => setFormData({ ...formData, type: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[#1E7B44]">
                      <option>Standard</option><option>Deluxe</option><option>Suite</option><option>Family</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Bed Type</label>
                    <select value={formData.bed} onChange={e => setFormData({ ...formData, bed: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[#1E7B44]">
                      <option>Twin</option><option>Queen</option><option>King</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Capacity</label>
                    <input type="number" required value={formData.capacity} onChange={e => setFormData({ ...formData, capacity: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[#1E7B44]" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Status</label>
                    <select value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[#1E7B44]">
                      <option>Available</option><option>Occupied</option><option>Reserved</option><option>Cleaning</option><option>Maintenance</option>
                    </select>
                  </div>
                </div>
                <div className="flex items-center gap-3 pt-4 mt-4 border-t border-gray-100">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition-colors">Cancel</button>
                  <button type="submit" disabled={addRoomMutation.isPending || updateRoomMutation.isPending} className="flex-1 px-4 py-2.5 bg-[#1E7B44] text-white font-semibold rounded-xl hover:bg-green-800 transition-colors shadow-sm disabled:opacity-70">
                    {editingRoom ? "Save Changes" : "Create Room"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default Rooms;
