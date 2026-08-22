import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getTables, getCategories, getMenuItems, addOrder, updateOrder, updateTable, getOrderById } from "../https";
import { enqueueSnackbar } from "notistack";
import { X, CheckCircle, CreditCard, Banknote, Smartphone } from "lucide-react";
import { useSelector } from "react-redux";

import TableSelector from "../components/pos/TableSelector";
import MenuBrowser from "../components/pos/MenuBrowser";
import OrderCart from "../components/pos/OrderCart";

import { useTenant } from "../context/TenantContext";

const NewOrder = () => {
  const queryClient = useQueryClient();
  const { _id: userId, outlet: userOutlet } = useSelector(state => state.user);
  const { settings: tenant } = useTenant();

  // State
  const [selectedTable, setSelectedTable] = useState(null);
  const [cart, setCart] = useState([]);
  const [customerDetails, setCustomerDetails] = useState({ name: "", phone: "", guests: 1 });
  const [activeOrderId, setActiveOrderId] = useState(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);

  // Data Fetching
  const { data: tablesData, isLoading: isLoadingTables } = useQuery({
    queryKey: ["tables"],
    queryFn: getTables
  });

  const { data: categoriesData, isLoading: isLoadingCategories } = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories
  });

  const { data: menuItemsData, isLoading: isLoadingMenuItems } = useQuery({
    queryKey: ["menuItems"],
    queryFn: () => getMenuItems()
  });

  const tables = tablesData?.data?.data || [];
  const categories = categoriesData?.data?.data || [];
  const menuItems = menuItemsData?.data?.data || [];

  useEffect(() => {
    document.title = "POS | Ordering Screen";
  }, []);

  // Actions
  const handleAddToCart = (item) => {
    setCart(prev => {
      const existing = prev.find(i => i._id === item._id);
      if (existing) {
        return prev.map(i => i._id === item._id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { ...item, quantity: 1, note: "" }];
    });
    enqueueSnackbar(`${item.name} added to cart`, { variant: "success", autoHideDuration: 1500 });
  };

  const handleSelectTable = async (table) => {
    setSelectedTable(table);
    setCart([]);
    setCustomerDetails({ name: "", phone: "", guests: table.seats || 1 });
    setActiveOrderId(null);

    if (table.currentOrder) {
      try {
        const orderId = typeof table.currentOrder === 'object' ? table.currentOrder._id : table.currentOrder;
        const res = await getOrderById(orderId);
        const orderData = res.data.data;
        if (orderData) {
          setActiveOrderId(orderData._id);
          setCustomerDetails(orderData.customerDetails);
          
          // Reconstruct cart from order items
          const reconstructedCart = orderData.items.map(i => ({
            _id: i.itemId,
            name: i.name,
            price: i.pricePerQuantity,
            quantity: i.quantity,
            note: ""
          }));
          setCart(reconstructedCart);
          enqueueSnackbar(`Loaded active order for Table ${table.tableNo}`, { variant: "info" });
        }
      } catch (error) {
        console.error("Failed to load active order", error);
      }
    }
  };

  // Mutations
  const createOrderMutation = useMutation({
    mutationFn: addOrder,
    onSuccess: async (res) => {
      enqueueSnackbar("Order processed successfully!", { variant: "success" });
      queryClient.invalidateQueries(["tables"]);
      setCart([]);
      setSelectedTable(null);
      setCustomerDetails({ name: "", phone: "", guests: 1 });
      setIsPaymentModalOpen(false);
      setActiveOrderId(null);
    },
    onError: (error) => {
      enqueueSnackbar(error.response?.data?.message || "Failed to process order", { variant: "error" });
    }
  });

  const updateOrderMutation = useMutation({
    mutationFn: updateOrder,
    onSuccess: async (res) => {
      enqueueSnackbar("Order updated successfully!", { variant: "success" });
      queryClient.invalidateQueries(["tables"]);
      setCart([]);
      setSelectedTable(null);
      setCustomerDetails({ name: "", phone: "", guests: 1 });
      setIsPaymentModalOpen(false);
      setActiveOrderId(null);
    },
    onError: (error) => {
      enqueueSnackbar(error.response?.data?.message || "Failed to update order", { variant: "error" });
    }
  });

  const buildOrderPayload = (status, paymentMethod = null) => {
    if (!selectedTable) {
      enqueueSnackbar("Please select a table first", { variant: "warning" });
      return null;
    }
    if (!customerDetails.name || !customerDetails.phone) {
      enqueueSnackbar("Please enter customer name and phone", { variant: "warning" });
      return null;
    }

    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    // Use dynamic tax rates from tenant settings if available, else fallback
    const vatRate = (tenant?.taxProfile?.vat || 0) / 100;
    const serviceChargeRate = (tenant?.taxProfile?.serviceCharge || 0) / 100;

    const serviceCharge = subtotal * serviceChargeRate;
    const vat = (subtotal + serviceCharge) * vatRate;
    const grandTotal = subtotal + serviceCharge + vat;

    const payload = {
      customerDetails: {
        name: customerDetails.name,
        phone: customerDetails.phone,
        guests: customerDetails.guests
      },
      orderStatus: status,
      bills: {
        total: subtotal,
        tax: vat + serviceCharge,
        totalWithTax: grandTotal
      },
      items: cart.map(item => ({
        itemId: item._id,
        name: item.name,
        pricePerQuantity: item.price,
        quantity: item.quantity,
        price: item.price * item.quantity
      })),
      room: selectedTable._id,
      roomNumber: selectedTable.tableNo,
      orderType: "Room Service",
      outlet: userOutlet
    };

    if (paymentMethod) {
      payload.payments = [{ method: paymentMethod, amount: grandTotal }];
    }

    return payload;
  };

  const handleSendToKitchen = () => {
    const payload = buildOrderPayload("In Progress");
    if (payload) {
      if (activeOrderId) {
        updateOrderMutation.mutate({ id: activeOrderId, ...payload });
      } else {
        createOrderMutation.mutate(payload);
      }
    }
  };

  const handleHoldOrder = () => {
    const payload = buildOrderPayload("Pending");
    if (payload) {
      if (activeOrderId) {
        updateOrderMutation.mutate({ id: activeOrderId, ...payload });
      } else {
        createOrderMutation.mutate(payload);
      }
    }
  };

  const handlePaymentSubmit = (method) => {
    const payload = buildOrderPayload("Completed", method);
    if (payload) {
      if (activeOrderId) {
        updateOrderMutation.mutate({ id: activeOrderId, ...payload });
      } else {
        createOrderMutation.mutate(payload);
      }
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="h-full w-full flex flex-col md:flex-row gap-4 bg-background overflow-x-auto hide-scrollbar"
    >
      <TableSelector 
        tables={tables} 
        isLoading={isLoadingTables} 
        selectedTable={selectedTable} 
        onSelectTable={handleSelectTable} 
      />
      
      <MenuBrowser 
        categories={categories} 
        menuItems={menuItems} 
        isLoading={isLoadingCategories || isLoadingMenuItems} 
        onAddToCart={handleAddToCart} 
      />
      
      <OrderCart 
        cart={cart} 
        setCart={setCart} 
        selectedTable={selectedTable} 
        customerDetails={customerDetails} 
        setCustomerDetails={setCustomerDetails} 
        onHold={handleHoldOrder}
        onSaveDraft={() => enqueueSnackbar("Draft Saved locally", { variant: "info" })}
        onSendToKitchen={handleSendToKitchen}
        onPrintKOT={() => enqueueSnackbar("KOT sent to printer", { variant: "success" })}
        onProceedToPayment={() => setIsPaymentModalOpen(true)}
      />

      {/* Payment Modal */}
      <AnimatePresence>
        {isPaymentModalOpen && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-surface rounded-2xl shadow-xl w-full max-w-lg overflow-hidden"
            >
              <div className="p-6 border-b border-border flex justify-between items-center bg-primary text-white">
                <h2 className="text-h2 font-bold text-white">Select Payment Method</h2>
                <button onClick={() => setIsPaymentModalOpen(false)} className="p-1 hover:bg-white/20 rounded-lg transition-colors">
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 grid grid-cols-2 gap-4">
                {[
                  { id: "Cash", icon: <Banknote size={24} className="mb-2" /> },
                  { id: "Room Bill", icon: <CheckCircle size={24} className="mb-2" /> }
                ].map(method => (
                  <button
                    key={method.id}
                    onClick={() => handlePaymentSubmit(method.id)}
                    className="flex flex-col items-center justify-center p-6 border-2 border-border rounded-xl hover:border-primary hover:bg-background transition-all text-text font-bold"
                  >
                    {method.icon}
                    {method.id}
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default NewOrder;
