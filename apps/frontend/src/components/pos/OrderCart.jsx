import React from "react";
import { Plus, Minus, Trash2, User, Phone, Users, Save, Send, Printer, CreditCard } from "lucide-react";
import Input from "../shared/Input";
import Button from "../shared/Button";
import Card from "../shared/Card";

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
    <Card className="flex-none w-[30%] lg:w-[25%] min-w-[300px] lg:min-w-[350px] flex flex-col h-full overflow-hidden !p-0">
      {/* Header & Customer Info */}
      <div className="p-4 border-b border-border bg-surface">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-h2 font-bold text-text">
            Current Order {selectedTable && <span className="text-success bg-successBg px-2 py-0.5 rounded text-sm ml-2">Table {selectedTable.tableNo}</span>}
          </h2>
          <span className="text-sm font-semibold text-subtext">{cart.length} Items</span>
        </div>

        <div className="space-y-2">
          <div className="flex gap-2">
            <div className="flex-1">
              <Input 
                placeholder="Customer Name"
                value={customerDetails.name}
                onChange={(e) => setCustomerDetails({...customerDetails, name: e.target.value})}
                icon={User}
                className="mb-0"
              />
            </div>
            <div className="w-28">
              <Input 
                placeholder="Phone"
                value={customerDetails.phone}
                onChange={(e) => setCustomerDetails({...customerDetails, phone: e.target.value})}
                icon={Phone}
                className="mb-0"
              />
            </div>
          </div>
          <div>
            <Input 
              type="number" 
              placeholder="Number of Guests"
              value={customerDetails.guests}
              onChange={(e) => setCustomerDetails({...customerDetails, guests: e.target.value})}
              icon={Users}
              className="mb-0"
            />
          </div>
        </div>
      </div>

      {/* Cart Items */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-background">
        {cart.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-subtext space-y-3">
            <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center border border-border">
              <Trash2 size={24} className="text-border" />
            </div>
            <p className="text-body2 font-medium">Cart is empty</p>
          </div>
        ) : (
          cart.map((item, idx) => (
            <div key={`${item._id}-${idx}`} className="flex gap-3 items-start group border-b border-border/50 pb-4 last:border-0 last:pb-0">
              <div className="flex-1">
                <div className="flex justify-between items-start">
                  <h3 className="text-body1 font-bold text-text leading-tight">{item.name}</h3>
                  <span className="text-body1 font-bold text-primary whitespace-nowrap ml-2">NPR {item.price * item.quantity}</span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-caption text-subtext font-medium">NPR {item.price} / each</span>
                </div>
                <div className="flex items-center justify-between mt-3">
                  <div className="flex items-center bg-white border border-border rounded-lg overflow-hidden">
                    <button onClick={() => updateQuantity(item._id, -1)} className="w-8 h-8 flex items-center justify-center text-subtext hover:bg-background transition-colors"><Minus size={14} /></button>
                    <span className="text-sm font-bold w-8 text-center text-text">{item.quantity}</span>
                    <button onClick={() => updateQuantity(item._id, 1)} className="w-8 h-8 flex items-center justify-center text-subtext hover:bg-background transition-colors"><Plus size={14} /></button>
                  </div>
                  <button onClick={() => removeItem(item._id)} className="p-2 text-border hover:text-danger hover:bg-dangerBg rounded-lg transition-colors">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Totals & Actions */}
      <div className="border-t border-border bg-surface">
        <div className="p-4 space-y-2 bg-background/50">
          <div className="flex justify-between text-caption font-medium text-subtext">
            <span>Subtotal</span>
            <span>NPR {subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-caption font-medium text-subtext">
            <span>Discount (0%)</span>
            <span>- NPR {discount.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-caption font-medium text-subtext">
            <span>Service Charge (10%)</span>
            <span>NPR {serviceCharge.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-caption font-medium text-subtext">
            <span>VAT (13%)</span>
            <span>NPR {vat.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-h3 font-black text-text pt-2 border-t border-border mt-2">
            <span>Grand Total</span>
            <span className="text-primary">NPR {grandTotal.toFixed(2)}</span>
          </div>
        </div>

        <div className="p-4 grid grid-cols-2 gap-2">
          <Button 
            title={<><Save size={16} className="mr-2" /> Hold</>}
            onPress={onHold}
            disabled={cart.length === 0}
            className="bg-white border border-border !text-text hover:bg-background shadow-sm"
          />
          <Button 
            title={<><Printer size={16} className="mr-2" /> Print</>}
            onPress={onPrintKOT}
            disabled={cart.length === 0}
            className="bg-white border border-border !text-text hover:bg-background shadow-sm"
          />
          <Button 
            title={<><Send size={16} className="mr-2" /> Kitchen</>}
            onPress={onSendToKitchen}
            disabled={cart.length === 0}
            className="bg-[#F2994A] border-[#F2994A] hover:bg-[#e08b41] shadow-sm text-white"
          />
          <Button 
            title={<><CreditCard size={16} className="mr-2" /> Pay</>}
            onPress={onProceedToPayment}
            disabled={cart.length === 0}
            className="bg-success border-success hover:bg-success/90 shadow-sm text-white"
          />
        </div>
      </div>
    </Card>
  );
};

export default OrderCart;
