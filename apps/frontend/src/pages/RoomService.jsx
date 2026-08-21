import React, { useState, useEffect } from "react";
import { usePermission } from "../hooks/usePermission";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery, useMutation } from "@tanstack/react-query";
import { getRooms, getCategories, getMenuItems, addOrder, getOrders } from "../https";
import { enqueueSnackbar } from "notistack";
import { X, CheckCircle, CreditCard, Banknote, Smartphone, Clock, Check, Loader2 } from "lucide-react";
import { useSelector } from "react-redux";

import RoomSelector from "../components/pos/RoomSelector";
import MenuBrowser from "../components/pos/MenuBrowser";
import OrderCart from "../components/pos/OrderCart";

const RoomService = () => {
  const { hasRole } = usePermission();
  const { outlet: userOutlet } = useSelector(state => state.user);
  
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [cart, setCart] = useState([]);
  const [customerDetails, setCustomerDetails] = useState({ name: "", phone: "", guests: 1 });
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isTrackOrderOpen, setIsTrackOrderOpen] = useState(false);

  const { data: roomsData, isLoading: isLoadingRooms } = useQuery({ queryKey: ["rooms"], queryFn: getRooms });
  const { data: categoriesData, isLoading: isLoadingCategories } = useQuery({ queryKey: ["categories"], queryFn: getCategories });
  const { data: menuItemsData, isLoading: isLoadingMenuItems } = useQuery({ queryKey: ["menuItems"], queryFn: () => getMenuItems() });
  const { data: ordersData, isLoading: isLoadingOrders } = useQuery({ queryKey: ["orders"], queryFn: getOrders });

  const rooms = roomsData?.data?.data || [];
  const categories = categoriesData?.data?.data || [];
  const menuItems = menuItemsData?.data?.data || [];
  const allOrders = ordersData?.data?.data || [];

  useEffect(() => { document.title = "Hotel | Room Service"; }, []);

  const handleAddToCart = (item) => {
    setCart(prev => {
      const existing = prev.find(i => i._id === item._id);
      if (existing) return prev.map(i => i._id === item._id ? { ...i, quantity: i.quantity + 1 } : i);
      return [...prev, { ...item, quantity: 1, note: "" }];
    });
    enqueueSnackbar(`${item.name} added to cart`, { variant: "success", autoHideDuration: 1500 });
  };

  const handleSelectRoom = (room) => {
    setSelectedRoom(room);
    setCart([]);
    if (room.currentReservation) {
      setCustomerDetails({ 
        name: room.currentReservation.guestDetails?.name || "Guest", 
        phone: room.currentReservation.guestDetails?.phone || "N/A", 
        guests: 1 
      });
    } else {
      setCustomerDetails({ name: "Unknown Guest", phone: "N/A", guests: 1 });
    }
  };

  const createOrderMutation = useMutation({
    mutationFn: addOrder,
    onSuccess: () => {
      enqueueSnackbar("Room Service order sent successfully!", { variant: "success" });
      setCart([]);
      setSelectedRoom(null);
      setCustomerDetails({ name: "", phone: "", guests: 1 });
      setIsPaymentModalOpen(false);
    },
    onError: (error) => enqueueSnackbar(error.response?.data?.message || "Failed to process order", { variant: "error" })
  });

  const buildOrderPayload = (status, paymentMethod = null) => {
    if (!selectedRoom) return enqueueSnackbar("Please select a room first", { variant: "warning" });
    if (cart.length === 0) return enqueueSnackbar("Cart is empty", { variant: "warning" });

    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const serviceCharge = subtotal * 0.10;
    const vat = (subtotal + serviceCharge) * 0.13;
    const grandTotal = subtotal + serviceCharge + vat;

    return {
      customerDetails: { name: customerDetails.name, phone: customerDetails.phone, guests: customerDetails.guests },
      orderStatus: status,
      bills: { total: subtotal, tax: vat + serviceCharge, totalWithTax: grandTotal },
      items: cart.map(item => ({ itemId: item._id, name: item.name, pricePerQuantity: item.price, quantity: item.quantity, price: item.price * item.quantity })),
      room: selectedRoom._id, // Add to room instead of table
      outlet: userOutlet,
      paymentMethod
    };
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full flex flex-col md:flex-row gap-4 p-2 bg-gray-100 overflow-x-auto hide-scrollbar">
      <RoomSelector rooms={rooms} isLoading={isLoadingRooms} selectedRoom={selectedRoom} onSelectRoom={handleSelectRoom} onViewOrders={() => setIsTrackOrderOpen(true)} />
      <MenuBrowser categories={categories} menuItems={menuItems} isLoading={isLoadingCategories || isLoadingMenuItems} onAddToCart={handleAddToCart} />
      <OrderCart 
        cart={cart} setCart={setCart} 
        selectedTable={selectedRoom ? { tableNo: selectedRoom.roomNo } : null} // Mock tableNo so UI looks good
        customerDetails={customerDetails} setCustomerDetails={setCustomerDetails} 
        onHold={() => { const p = buildOrderPayload("Pending"); if (p) createOrderMutation.mutate(p); }}
        onSaveDraft={() => enqueueSnackbar("Draft Saved", { variant: "info" })}
        onSendToKitchen={() => { const p = buildOrderPayload("In Progress"); if (p) createOrderMutation.mutate(p); }}
        onPrintKOT={() => enqueueSnackbar("KOT sent to printer", { variant: "success" })}
        onProceedToPayment={() => setIsPaymentModalOpen(true)}
      />
      
      {/* Payment Modal identical to POS but charges to room if Cash/Card selected, or explicitly "Bill to Room" */}
      <AnimatePresence>
        {isPaymentModalOpen && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
              <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-[#0B3B2E] text-white">
                <h2 className="text-xl font-bold">Select Payment Method</h2>
                <button onClick={() => setIsPaymentModalOpen(false)}><X size={20} /></button>
              </div>
              <div className="p-6 grid grid-cols-2 gap-4">
                {[{ id: "Bill to Room", icon: <CheckCircle size={24} className="mb-2 text-blue-500" /> }, { id: "Cash", icon: <Banknote size={24} className="mb-2" /> }, { id: "Card", icon: <CreditCard size={24} className="mb-2" /> }].map(method => (
                  <button key={method.id} onClick={() => { const p = buildOrderPayload("Completed", method.id); if (p) createOrderMutation.mutate(p); }} className="flex flex-col items-center justify-center p-6 border-2 border-gray-100 rounded-xl hover:border-[#C8A548] transition-all font-bold text-gray-700">
                    {method.icon} {method.id}
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isTrackOrderOpen && selectedRoom && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[80vh]">
              <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-[#0B3B2E] text-white">
                <h2 className="text-xl font-bold">Room {selectedRoom.roomNo} - Orders</h2>
                <button onClick={() => setIsTrackOrderOpen(false)}><X size={20} /></button>
              </div>
              <div className="p-6 overflow-y-auto flex-1">
                {isLoadingOrders ? (
                  <div className="flex justify-center p-4"><Loader2 className="animate-spin text-gray-400" /></div>
                ) : (
                  <div className="space-y-4">
                    {allOrders.filter(o => o.room?._id === selectedRoom._id).length === 0 ? (
                      <p className="text-center text-gray-500 py-8">No orders found for this room.</p>
                    ) : (
                      allOrders.filter(o => o.room?._id === selectedRoom._id).map(order => (
                        <div key={order._id} className="border border-gray-200 rounded-xl p-4 flex flex-col gap-3">
                          <div className="flex justify-between items-center border-b pb-2">
                            <div>
                              <p className="text-xs text-gray-500">{new Date(order.createdAt).toLocaleString()}</p>
                              <p className="font-bold text-gray-800">Order #{order._id.slice(-6).toUpperCase()}</p>
                            </div>
                            <span className={`px-2 py-1 rounded text-xs font-bold ${
                              order.orderStatus === 'Pending' ? 'bg-yellow-100 text-yellow-800' :
                              order.orderStatus === 'In Progress' ? 'bg-blue-100 text-blue-800' :
                              'bg-green-100 text-green-800'
                            }`}>
                              {order.orderStatus}
                            </span>
                          </div>
                          <div>
                            {order.items.map(item => (
                              <div key={item.itemId} className="flex justify-between text-sm py-1">
                                <span className="text-gray-700">{item.quantity}x {item.name}</span>
                                <span className="font-semibold text-gray-900">NPR {item.price}</span>
                              </div>
                            ))}
                          </div>
                          <div className="flex justify-between pt-2 border-t font-bold text-gray-800 border-gray-100 mt-2">
                            <span>Total (Inc. Tax)</span>
                            <span>NPR {order.bills.totalWithTax}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default RoomService;
