import React, { useEffect } from "react";
import { motion } from "framer-motion";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Printer, Download, CheckCircle2 } from "lucide-react";
import Card from "../components/shared/Card";
import Button from "../components/shared/Button";

const OrderDetails = () => {
  const navigate = useNavigate();
  const { id } = useParams(); // normally would fetch based on id

  useEffect(() => {
    document.title = "POS | Order Details";
  }, []);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="max-w-5xl mx-auto h-full flex flex-col"
    >
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-subtext hover:text-text transition-colors mb-6 self-start font-medium text-sm">
        <ArrowLeft size={16} />
        Back to Orders
      </button>

      <Card className="flex flex-col overflow-hidden !p-0">
        {/* Header */}
        <div className="p-6 md:p-8 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-h1 font-bold text-text tracking-tight">Order Details</h1>
            <div className="flex items-center gap-3 mt-2">
              <span className="text-text font-semibold">#ORD-2024-0514-003</span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-successBg text-success">Completed</span>
            </div>
            <p className="text-sm text-subtext mt-1">Dine In • Room 102</p>
            <p className="text-xs text-subtext/70 mt-0.5">May 14, 2024 at 10:25 AM</p>
          </div>
          
          <div className="flex items-center gap-3">
            <button className="flex items-center gap-2 text-sm font-semibold text-text bg-white border border-border hover:bg-background px-4 py-2 rounded-lg transition-colors">
              <Printer size={16} /> Print Bill
            </button>
            <button className="flex items-center gap-2 text-sm font-semibold text-text bg-white border border-border hover:bg-background px-4 py-2 rounded-lg transition-colors">
              <Download size={16} /> Download
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          
          <div className="md:col-span-2 space-y-8">
            <div>
              <h2 className="text-sm font-semibold text-text mb-4 uppercase tracking-wider">Customer</h2>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-background flex items-center justify-center text-subtext font-bold">
                  JD
                </div>
                <div>
                  <p className="font-semibold text-text text-sm">John Doe</p>
                  <p className="text-subtext text-xs">+971 50222131</p>
                </div>
              </div>
            </div>

            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border text-xs text-subtext uppercase">
                  <th className="py-3 font-medium">Item</th>
                  <th className="py-3 font-medium">Qty</th>
                  <th className="py-3 font-medium">Price</th>
                  <th className="py-3 font-medium text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50 text-sm">
                {[
                  { name: "Chicken Sekuwa", qty: 1, price: 650, total: 650 },
                  { name: "Margherita Pizza", qty: 1, price: 850, total: 850 },
                  { name: "Momo (Steam)", qty: 1, price: 180, total: 180 }
                ].map((item, idx) => (
                  <tr key={idx}>
                    <td className="py-4 flex items-center gap-3">
                      <div className="w-10 h-10 rounded bg-background overflow-hidden flex-shrink-0">
                        <img src={`https://ui-avatars.com/api/?name=${item.name.charAt(0)}&background=random&color=fff`} className="w-full h-full object-cover" />
                      </div>
                      <span className="font-semibold text-text">{item.name}</span>
                    </td>
                    <td className="py-4 text-subtext">{item.qty}</td>
                    <td className="py-4 text-subtext">NPR {item.price}</td>
                    <td className="py-4 text-right font-medium text-text">NPR {item.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:col-span-1 space-y-6">
            <div className="bg-background rounded-xl p-6 border border-border">
              <div className="space-y-4 text-sm mb-6">
                <div className="flex justify-between">
                  <span className="text-subtext">Subtotal</span>
                  <span className="font-semibold text-text">NPR 1,680</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-subtext">Service Charge (10%)</span>
                  <span className="font-semibold text-text">NPR 168</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-subtext">Tax (13%)</span>
                  <span className="font-semibold text-text">NPR 236</span>
                </div>
              </div>
              <div className="flex justify-between pt-4 border-t border-border">
                <span className="font-bold text-text text-base">Total</span>
                <span className="font-bold text-text text-base">NPR 2,891</span>
              </div>
            </div>

            <div className="bg-background rounded-xl p-6 border border-border space-y-4 text-sm">
              <div className="flex justify-between">
                <span className="text-subtext">Paid</span>
                <span className="font-semibold text-text">NPR 2,891</span>
              </div>
              <div className="flex justify-between">
                <span className="text-subtext">Method</span>
                <span className="font-semibold text-text">eSewa</span>
              </div>
              <div className="flex justify-between">
                <span className="text-subtext">Status</span>
                <span className="font-semibold text-success">Completed</span>
              </div>
            </div>
          </div>

        </div>

        {/* Timeline Footer */}
        <div className="px-6 md:px-8 py-6 bg-background border-t border-border flex items-center justify-between overflow-x-auto gap-8">
          {[
            { label: 'Order Placed', time: '10:25 AM', done: true },
            { label: 'In Kitchen', time: '10:30 AM', done: true },
            { label: 'Served', time: '10:45 AM', done: true },
            { label: 'Completed', time: '10:50 AM', done: true }
          ].map((step, idx, arr) => (
            <div key={idx} className="flex-1 min-w-[120px] relative">
              <div className="flex flex-col items-center text-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center relative z-10 ${step.done ? 'bg-primary text-white' : 'bg-white border border-border text-subtext'}`}>
                  <CheckCircle2 size={16} />
                </div>
                <p className={`text-sm font-semibold mt-2 ${step.done ? 'text-text' : 'text-subtext'}`}>{step.label}</p>
                <p className="text-xs text-subtext/70 mt-0.5">{step.time}</p>
              </div>
              {idx !== arr.length - 1 && (
                <div className={`absolute top-4 left-1/2 w-full h-0.5 ${step.done ? 'bg-primary' : 'bg-border'}`} style={{ width: 'calc(100% - 2rem)', left: 'calc(50% + 1rem)' }}></div>
              )}
            </div>
          ))}
        </div>

      </Card>
    </motion.div>
  );
};

export default OrderDetails;
