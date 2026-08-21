import React, { useState, useEffect } from "react";
import { usePermission } from "../hooks/usePermission";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Edit, Trash2, Plus, Loader2, CheckCircle, Clock, XCircle, LogOut, FileText, UserPlus, FileSpreadsheet } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getReservations, createReservation, updateReservation, deleteReservation, getRooms } from "../https";
import { enqueueSnackbar } from "notistack";
import { useSelector } from "react-redux";

const Reservations = () => {
  const { hasRole, hasPermission } = usePermission();
  const queryClient = useQueryClient();
  const { outlet: userOutlet } = useSelector(state => state.user);

  const [activeTab, setActiveTab] = useState("all");
  const [viewMode, setViewMode] = useState("list");
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCheckOutModalOpen, setIsCheckOutModalOpen] = useState(false);
  const [selectedRes, setSelectedRes] = useState(null);

  const [formData, setFormData] = useState({
    name: "", phone: "", email: "", idType: "Passport", idNumber: "",
    room: "", checkInDate: "", checkOutDate: "", status: "Pending",
    specialRequests: "", deposit: 0, totalRoomAmount: 0
  });

  useEffect(() => { document.title = "POS | Reservations"; }, []);

  const { data: resData, isLoading } = useQuery({ queryKey: ["reservations"], queryFn: getReservations });
  const { data: roomsData } = useQuery({ queryKey: ["rooms"], queryFn: getRooms });

  const reservations = resData?.data?.data || [];
  const rooms = roomsData?.data?.data || [];

  const createMutation = useMutation({
    mutationFn: createReservation,
    onSuccess: () => { enqueueSnackbar("Reservation created", { variant: "success" }); queryClient.invalidateQueries(["reservations"]); queryClient.invalidateQueries(["rooms"]); setIsModalOpen(false); },
    onError: (e) => enqueueSnackbar(e.response?.data?.message || "Error", { variant: "error" })
  });

  const updateMutation = useMutation({
    mutationFn: updateReservation,
    onSuccess: () => { enqueueSnackbar("Updated successfully", { variant: "success" }); queryClient.invalidateQueries(["reservations"]); queryClient.invalidateQueries(["rooms"]); setIsModalOpen(false); setIsCheckOutModalOpen(false); },
    onError: (e) => enqueueSnackbar(e.response?.data?.message || "Error", { variant: "error" })
  });

  const deleteMutation = useMutation({
    mutationFn: deleteReservation,
    onSuccess: () => { enqueueSnackbar("Deleted successfully", { variant: "success" }); queryClient.invalidateQueries(["reservations"]); queryClient.invalidateQueries(["rooms"]); }
  });

  const openModal = (res = null) => {
    if (res) {
      setSelectedRes(res);
      setFormData({
        name: res.guestDetails.name, phone: res.guestDetails.phone, email: res.guestDetails.email, idType: res.guestDetails.idType, idNumber: res.guestDetails.idNumber,
        room: res.room?._id || "", checkInDate: res.checkInDate.split("T")[0], checkOutDate: res.checkOutDate.split("T")[0], status: res.status,
        specialRequests: res.specialRequests, deposit: res.financials.deposit, totalRoomAmount: res.financials.totalRoomAmount
      });
    } else {
      setSelectedRes(null);
      setFormData({ name: "", phone: "", email: "", idType: "Passport", idNumber: "", room: "", checkInDate: "", checkOutDate: "", status: "Pending", specialRequests: "", deposit: 0, totalRoomAmount: 0 });
    }
    setIsModalOpen(true);
  };

  const handleCheckIn = (res) => {
    updateMutation.mutate({ id: res._id, status: "Checked-in", checkedInAt: new Date() });
  };

  const handleCheckOutPrompt = (res) => {
    setSelectedRes(res);
    setIsCheckOutModalOpen(true);
  };

  const processCheckOut = () => {
    updateMutation.mutate({ id: selectedRes._id, status: "Checked-out", checkedOutAt: new Date() });
    enqueueSnackbar("Invoice Generated & Checked out!", { variant: "info" });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      guestDetails: { name: formData.name, phone: formData.phone, email: formData.email, idType: formData.idType, idNumber: formData.idNumber },
      room: formData.room, checkInDate: formData.checkInDate, checkOutDate: formData.checkOutDate, status: formData.status, specialRequests: formData.specialRequests,
      financials: { totalRoomAmount: formData.totalRoomAmount, deposit: formData.deposit, outstanding: formData.totalRoomAmount - formData.deposit },
      outlet: userOutlet
    };
    if (selectedRes) updateMutation.mutate({ id: selectedRes._id, ...payload });
    else createMutation.mutate(payload);
  };

  const todayStr = new Date().toISOString().split("T")[0];
  const filtered = reservations.filter(r => {
    let matchesTab = true;
    if (activeTab === "today-in") {
      matchesTab = r.checkInDate && r.checkInDate.split("T")[0] === todayStr;
    } else if (activeTab === "today-out") {
      matchesTab = r.checkOutDate && r.checkOutDate.split("T")[0] === todayStr;
    } else if (activeTab !== "all") {
      matchesTab = r?.status?.toLowerCase() === activeTab.toLowerCase();
    }
    const matchesSearch = r?.guestDetails?.name?.toLowerCase().includes(searchQuery.toLowerCase()) || r?.guestDetails?.phone?.includes(searchQuery);
    return matchesTab && matchesSearch;
  });

  const generateDates = () => {
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      dates.push(d);
    }
    return dates;
  };
  const timelineDates = generateDates();

  const getStatusColor = (status) => {
    switch (status) {
      case "Pending": return "bg-yellow-100 text-yellow-800";
      case "Confirmed": return "bg-blue-100 text-blue-800";
      case "Checked-in": return "bg-green-100 text-green-800";
      case "Checked-out": return "bg-gray-100 text-gray-800";
      case "Cancelled": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full flex flex-col bg-gray-50 p-4 gap-4 overflow-hidden">
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h1 className="text-2xl font-bold text-gray-800 tracking-tight">Reservations</h1>
        <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <input type="text" placeholder="Search guests..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#1E7B44] transition-all" />
          </div>
          <button onClick={() => setViewMode(v => v === "list" ? "timeline" : "list")} className="bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 text-sm font-semibold px-4 py-2 rounded-lg transition-colors shadow-sm flex items-center gap-2 whitespace-nowrap w-full sm:w-auto">
            {viewMode === "list" ? <Clock size={16} /> : <FileText size={16} />}
            {viewMode === "list" ? "Timeline View" : "List View"}
          </button>
          <button onClick={() => openModal()} className="bg-[#1E7B44] hover:bg-green-800 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors shadow-sm flex items-center gap-2 whitespace-nowrap w-full sm:w-auto">
            <Plus size={16} /> New Reservation
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex-1 flex flex-col overflow-hidden">
        <div className="px-6 border-b border-gray-100">
          <div className="flex items-center gap-6 overflow-x-auto hide-scrollbar">
            {[
              { id: "all", label: "All" }, 
              { id: "today-in", label: "Today's Check-ins" }, 
              { id: "today-out", label: "Today's Check-outs" }, 
              { id: "pending", label: "Pending" }, 
              { id: "confirmed", label: "Confirmed" }, 
              { id: "checked-in", label: "Checked-In" }, 
              { id: "checked-out", label: "Checked-Out" }, 
              { id: "cancelled", label: "Cancelled" }
            ].map((tab) => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`py-4 text-sm font-semibold whitespace-nowrap transition-colors relative ${activeTab === tab.id ? "text-[#1E7B44]" : "text-gray-500 hover:text-gray-700"}`}>
                {tab.label}
                {activeTab === tab.id && <motion.div layoutId="resTabs" className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#1E7B44] rounded-t-full" />}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-white">
          {isLoading ? <div className="flex justify-center p-8"><Loader2 className="animate-spin text-gray-400" size={32} /></div> : viewMode === "timeline" ? (
            <div className="min-w-[800px] h-full flex flex-col">
              <div className="flex border-b border-gray-200 bg-gray-50 sticky top-0 z-10">
                <div className="w-48 shrink-0 p-4 font-bold text-gray-700 border-r border-gray-200">Rooms</div>
                {timelineDates.map(date => (
                  <div key={date.toISOString()} className="flex-1 min-w-[120px] p-4 text-center border-r border-gray-200">
                    <p className="text-xs font-semibold text-gray-500 uppercase">{date.toLocaleDateString('en-US', { weekday: 'short' })}</p>
                    <p className="text-lg font-black text-gray-800">{date.getDate()}</p>
                  </div>
                ))}
              </div>
              <div className="flex-1 overflow-y-auto">
                {rooms.map(room => (
                  <div key={room._id} className="flex border-b border-gray-100 hover:bg-gray-50/50">
                    <div className="w-48 shrink-0 p-4 border-r border-gray-200 bg-white sticky left-0 z-10 flex items-center justify-between">
                      <div>
                        <p className="font-bold text-gray-800">{room.roomNo}</p>
                        <p className="text-xs text-gray-500">{room.type}</p>
                      </div>
                    </div>
                    {timelineDates.map(date => {
                      const resForDate = reservations.find(r => {
                        if (r.room?._id !== room._id) return false;
                        if (r.status === 'Cancelled') return false;
                        const dStr = date.toISOString().split("T")[0];
                        const inStr = r.checkInDate.split("T")[0];
                        const outStr = r.checkOutDate.split("T")[0];
                        return dStr >= inStr && dStr < outStr; // Booking is active on this night
                      });
                      return (
                        <div key={date.toISOString()} className="flex-1 min-w-[120px] p-2 border-r border-gray-100 relative">
                          {resForDate && (
                            <div 
                              onClick={() => openModal(resForDate)}
                              className={`w-full h-full min-h-[60px] rounded-lg p-2 cursor-pointer shadow-sm border border-black/5 ${
                                resForDate.status === 'Checked-in' ? 'bg-green-500 text-white' : 
                                resForDate.status === 'Confirmed' ? 'bg-blue-500 text-white' : 
                                'bg-yellow-400 text-yellow-900'
                              }`}
                            >
                              <p className="text-xs font-bold truncate">{resForDate.guestDetails.name}</p>
                              <p className="text-[10px] opacity-80">{resForDate.status}</p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-gray-50">
                <tr className="border-b border-gray-100 text-xs text-gray-500 font-semibold uppercase tracking-wider">
                  <th className="py-4 px-6 font-medium">Guest</th>
                  <th className="py-4 px-6 font-medium">Room</th>
                  <th className="py-4 px-6 font-medium">Dates</th>
                  <th className="py-4 px-6 font-medium">Status</th>
                  <th className="py-4 px-6 font-medium">Financials</th>
                  <th className="py-4 px-6 font-medium text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {filtered.map(res => (
                  <tr key={res._id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-4 px-6">
                      <p className="font-bold text-gray-900">{res.guestDetails.name}</p>
                      <p className="text-xs text-gray-500">{res.guestDetails.phone}</p>
                    </td>
                    <td className="py-4 px-6 font-semibold text-gray-800">{res.room?.roomNo || "Unassigned"}</td>
                    <td className="py-4 px-6 text-gray-600 text-xs">
                      <p><span className="font-medium text-green-600">IN:</span> {new Date(res.checkInDate).toLocaleDateString()}</p>
                      <p><span className="font-medium text-red-600">OUT:</span> {new Date(res.checkOutDate).toLocaleDateString()}</p>
                    </td>
                    <td className="py-4 px-6"><span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${getStatusColor(res.status)}`}>{res.status}</span></td>
                    <td className="py-4 px-6 text-xs text-gray-600">
                      <p>Total: NPR {res.financials.totalRoomAmount}</p>
                      <p>Dep: NPR {res.financials.deposit}</p>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center justify-center gap-2">
                        {res.status === "Confirmed" && (
                          <button onClick={() => handleCheckIn(res)} title="Check In" className="text-white bg-[#1E7B44] hover:bg-green-700 transition-colors p-1.5 rounded-lg flex items-center gap-1 text-xs font-bold"><UserPlus size={14} /> In</button>
                        )}
                        {res.status === "Checked-in" && (
                          <button onClick={() => handleCheckOutPrompt(res)} title="Check Out" className="text-white bg-red-500 hover:bg-red-600 transition-colors p-1.5 rounded-lg flex items-center gap-1 text-xs font-bold"><LogOut size={14} /> Out</button>
                        )}
                        <button onClick={() => openModal(res)} className="text-gray-400 hover:text-blue-500 transition-colors p-1"><Edit size={16} /></button>
                        <button onClick={() => deleteMutation.mutate(res._id)} className="text-gray-400 hover:text-red-500 transition-colors p-1"><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col">
              <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-[#0B3B2E] text-white">
                <h2 className="text-xl font-bold">{selectedRes ? "Edit Reservation" : "New Reservation"}</h2>
                <button onClick={() => setIsModalOpen(false)}><XCircle size={24} className="hover:text-gray-200" /></button>
              </div>
              <div className="p-6 overflow-y-auto flex-1">
                <form id="resForm" onSubmit={handleSubmit} className="space-y-6">
                  <div>
                    <h3 className="text-sm font-black text-gray-800 uppercase tracking-wide border-b pb-2 mb-4">Guest Info</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div><label className="block text-xs font-bold text-gray-600 mb-1">Name</label><input type="text" required value={formData.name} onChange={e=>setFormData({...formData, name:e.target.value})} className="w-full p-2 border rounded" /></div>
                      <div><label className="block text-xs font-bold text-gray-600 mb-1">Phone</label><input type="text" required value={formData.phone} onChange={e=>setFormData({...formData, phone:e.target.value})} className="w-full p-2 border rounded" /></div>
                      <div><label className="block text-xs font-bold text-gray-600 mb-1">Email</label><input type="email" value={formData.email} onChange={e=>setFormData({...formData, email:e.target.value})} className="w-full p-2 border rounded" /></div>
                      <div className="flex gap-2">
                        <div className="w-1/3"><label className="block text-xs font-bold text-gray-600 mb-1">ID Type</label><select value={formData.idType} onChange={e=>setFormData({...formData, idType:e.target.value})} className="w-full p-2 border rounded"><option>Passport</option><option>National ID</option><option>Driving License</option></select></div>
                        <div className="flex-1"><label className="block text-xs font-bold text-gray-600 mb-1">ID Number</label><input type="text" value={formData.idNumber} onChange={e=>setFormData({...formData, idNumber:e.target.value})} className="w-full p-2 border rounded" /></div>
                      </div>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-gray-800 uppercase tracking-wide border-b pb-2 mb-4">Stay Details</h3>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-600 mb-1">Room Assignment</label>
                        <select required value={formData.room} onChange={e=>setFormData({...formData, room:e.target.value})} className="w-full p-2 border rounded">
                          <option value="">Select Room</option>
                          {rooms.map(r => <option key={r._id} value={r._id}>{r.roomNo} - {r.type} (NPR {r.pricePerNight})</option>)}
                        </select>
                      </div>
                      <div><label className="block text-xs font-bold text-gray-600 mb-1">Check-in</label><input type="date" required value={formData.checkInDate} onChange={e=>setFormData({...formData, checkInDate:e.target.value})} className="w-full p-2 border rounded" /></div>
                      <div><label className="block text-xs font-bold text-gray-600 mb-1">Check-out</label><input type="date" required value={formData.checkOutDate} onChange={e=>setFormData({...formData, checkOutDate:e.target.value})} className="w-full p-2 border rounded" /></div>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div><label className="block text-xs font-bold text-gray-600 mb-1">Status</label><select value={formData.status} onChange={e=>setFormData({...formData, status:e.target.value})} className="w-full p-2 border rounded"><option>Pending</option><option>Confirmed</option><option>Checked-in</option><option>Checked-out</option><option>Cancelled</option></select></div>
                    <div><label className="block text-xs font-bold text-gray-600 mb-1">Total Amount (NPR)</label><input type="number" required value={formData.totalRoomAmount} onChange={e=>setFormData({...formData, totalRoomAmount:e.target.value})} className="w-full p-2 border rounded" /></div>
                    <div><label className="block text-xs font-bold text-gray-600 mb-1">Deposit Paid (NPR)</label><input type="number" required value={formData.deposit} onChange={e=>setFormData({...formData, deposit:e.target.value})} className="w-full p-2 border rounded" /></div>
                  </div>
                </form>
              </div>
              <div className="p-4 border-t border-gray-100 flex justify-end gap-3 bg-gray-50">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2 border rounded-lg font-bold text-gray-600">Cancel</button>
                <button type="submit" form="resForm" disabled={createMutation.isPending || updateMutation.isPending} className="px-5 py-2 bg-[#1E7B44] text-white rounded-lg font-bold hover:bg-green-800 disabled:opacity-50">Save Reservation</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isCheckOutModalOpen && selectedRes && (
          <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
              <div className="p-6 border-b border-gray-100 bg-[#0B3B2E] text-white flex justify-between">
                <h2 className="text-xl font-bold flex items-center gap-2"><FileSpreadsheet /> Checkout & Invoice</h2>
                <button onClick={() => setIsCheckOutModalOpen(false)}><XCircle /></button>
              </div>
              <div className="p-6 space-y-4">
                <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                  <div className="flex justify-between mb-2"><span className="text-gray-600 font-bold">Room Charges:</span> <span>NPR {selectedRes.financials.totalRoomAmount}</span></div>
                  <div className="flex justify-between mb-2"><span className="text-gray-600 font-bold">Room Service:</span> <span>NPR {selectedRes.financials.restaurantCharges}</span></div>
                  <div className="flex justify-between mb-2 text-green-600"><span className="font-bold">Deposit Paid:</span> <span>- NPR {selectedRes.financials.deposit}</span></div>
                  <div className="flex justify-between pt-2 border-t mt-2 text-lg font-black"><span className="text-gray-800">Balance Due:</span> <span className="text-red-500">NPR {selectedRes.financials.totalRoomAmount + selectedRes.financials.restaurantCharges - selectedRes.financials.deposit}</span></div>
                </div>
              </div>
              <div className="p-4 border-t flex gap-3">
                <button onClick={processCheckOut} className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2"><LogOut size={18} /> Confirm Checkout</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default Reservations;
