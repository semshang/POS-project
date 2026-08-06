import React from "react";
import { Plus, Minus, Trash2, User, Phone, Users, Save, Send, Printer, CreditCard, ChevronDown } from "lucide-react";

const OrderCart = ({ 
  cart, 
  setCart, 
  selectedTable, 
  customerDetails, 
  setCustomerDetails, 
  onHold, 
  onSaveDraft, 
  onSendToKitchen, 
  onPrintKOT, 
  onProceedToPayment 
}) => {

  const updateQuantity = (id, delta) => {
    setCart(cart.map(item => {
      if (item._id === id) {
        const newQty = item.quantity + delta;
        return newQty > 0 ? { ...item, quantity: newQty } : item;
      }
      return item;
    }));
  };

  const removeItem = (id) => {
    setCart(cart.filter(item => item._id !== id));
  };

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const serviceCharge = subtotal * 0.10; // 10% Service Charge
  const discount = 0; // Fixed 0 for now
  const vat = (subtotal + serviceCharge - discount) * 0.13; // 13% VAT
  const grandTotal = subtotal + serviceCharge + vat - discount;

  return (
    <div className="flex-[2] min-w-[350px] bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col h-full overflow-hidden">
      {/* Header & Customer Info */}
      <div className="p-4 border-b border-gray-100 bg-gray-50/50">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-800">
            Order Cart {selectedTable && <span className="text-[#1E7B44] bg-[#E6F4EA] px-2 py-0.5 rounded text-sm ml-2">Table {selectedTable.tableNo}</span>}
          </h2>
          <span className="text-sm font-semibold text-gray-500">{cart.length} Items</span>
        </div>

        <div className="space-y-2">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <User className="absolute left-2.5 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
              <input 
                type="text" 
                placeholder="Customer Name"
                value={customerDetails.name}
                onChange={(e) => setCustomerDetails({...customerDetails, name: e.target.value})}
                className="w-full pl-8 pr-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#0B3B2E] transition-colors placeholder:text-gray-400"
              />
            </div>
            <div className="relative w-28">
              <Phone className="absolute left-2.5 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
              <input 
                type="text" 
                placeholder="Phone"
                value={customerDetails.phone}
                onChange={(e) => setCustomerDetails({...customerDetails, phone: e.target.value})}
                className="w-full pl-8 pr-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#0B3B2E] transition-colors placeholder:text-gray-400"
              />
            </div>
          </div>
          <div className="relative w-full">
            <Users className="absolute left-2.5 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
            <input 
              type="number" 
              placeholder="Number of Guests"
              value={customerDetails.guests}
              onChange={(e) => setCustomerDetails({...customerDetails, guests: e.target.value})}
              className="w-full pl-8 pr-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#0B3B2E] transition-colors placeholder:text-gray-400"
            />
          </div>
        </div>
      </div>

      {/* Cart Items */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-white">
        {cart.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-gray-400 space-y-3">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center">
              <Trash2 size={24} className="text-gray-300" />
            </div>
            <p className="text-sm font-medium">Cart is empty</p>
          </div>
        ) : (
          cart.map((item, idx) => (
            <div key={`${item._id}-${idx}`} className="flex gap-3 items-start group">
              <div className="flex-1">
                <div className="flex justify-between items-start">
                  <h3 className="text-sm font-bold text-gray-800 leading-tight">{item.name}</h3>
                  <span className="text-sm font-bold text-[#0B3B2E] whitespace-nowrap ml-2">NPR {item.price * item.quantity}</span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs text-gray-500 font-medium">NPR {item.price} / each</span>
                </div>
                <div className="flex items-center justify-between mt-3">
                  <div className="flex items-center bg-gray-50 border border-gray-200 rounded-lg overflow-hidden">
                    <button onClick={() => updateQuantity(item._id, -1)} className="w-8 h-8 flex items-center justify-center text-gray-600 hover:bg-gray-200 transition-colors"><Minus size={14} /></button>
                    <span className="text-sm font-bold w-8 text-center text-gray-900">{item.quantity}</span>
                    <button onClick={() => updateQuantity(item._id, 1)} className="w-8 h-8 flex items-center justify-center text-gray-600 hover:bg-gray-200 transition-colors"><Plus size={14} /></button>
                  </div>
                  <button onClick={() => removeItem(item._id)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Totals & Actions */}
      <div className="border-t border-gray-100 bg-white">
        <div className="p-4 space-y-2 bg-gray-50/50">
          <div className="flex justify-between text-xs font-medium text-gray-500">
            <span>Subtotal</span>
            <span>NPR {subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-xs font-medium text-gray-500">
            <span>Discount (0%)</span>
            <span>- NPR {discount.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-xs font-medium text-gray-500">
            <span>Service Charge (10%)</span>
            <span>NPR {serviceCharge.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-xs font-medium text-gray-500">
            <span>VAT (13%)</span>
            <span>NPR {vat.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-lg font-black text-gray-900 pt-2 border-t border-gray-200 mt-2">
            <span>Grand Total</span>
            <span className="text-[#1E7B44]">NPR {grandTotal.toFixed(2)}</span>
          </div>
        </div>

        <div className="p-4 grid grid-cols-2 gap-2">
          <button 
            onClick={onHold}
            disabled={cart.length === 0}
            className="flex items-center justify-center gap-2 py-3 bg-white border border-gray-200 text-gray-700 font-bold text-sm rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save size={16} /> Hold Order
          </button>
          <button 
            onClick={onPrintKOT}
            disabled={cart.length === 0}
            className="flex items-center justify-center gap-2 py-3 bg-white border border-gray-200 text-gray-700 font-bold text-sm rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Printer size={16} /> Print KOT
          </button>
          <button 
            onClick={onSendToKitchen}
            disabled={cart.length === 0}
            className="flex items-center justify-center gap-2 py-3 bg-[#F2994A] text-white font-bold text-sm rounded-xl hover:bg-[#e08b41] transition-all shadow-sm shadow-orange-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send size={16} /> Kitchen
          </button>
          <button 
            onClick={onProceedToPayment}
            disabled={cart.length === 0}
            className="flex items-center justify-center gap-2 py-3 bg-[#1E7B44] text-white font-bold text-sm rounded-xl hover:bg-[#186638] transition-all shadow-sm shadow-green-600/20 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <CreditCard size={16} /> Pay Now
          </button>
        </div>
      </div>
    </div>
  );
};

export default OrderCart;
