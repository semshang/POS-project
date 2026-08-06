import React, { useEffect } from "react";
import { motion } from "framer-motion";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Printer, Download, CheckCircle2 } from "lucide-react";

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
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-500 hover:text-gray-900 transition-colors mb-6 self-start font-medium text-sm">
        <ArrowLeft size={16} />
        Back to Orders
      </button>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-6 md:p-8 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 tracking-tight">Order Details</h1>
            <div className="flex items-center gap-3 mt-2">
              <span className="text-gray-900 font-semibold">#ORD-2024-0514-003</span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-50 text-green-600">Completed</span>
            </div>
            <p className="text-sm text-gray-500 mt-1">Dine In • Room 102</p>
            <p className="text-xs text-gray-400 mt-0.5">May 14, 2024 at 10:25 AM</p>
          </div>
          
          <div className="flex items-center gap-3">
            <button className="flex items-center gap-2 text-sm font-semibold text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 px-4 py-2 rounded-lg transition-colors">
              <Printer size={16} /> Print Bill
            </button>
            <button className="flex items-center gap-2 text-sm font-semibold text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 px-4 py-2 rounded-lg transition-colors">
              <Download size={16} /> Download
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          
          <div className="md:col-span-2 space-y-8">
            <div>
              <h2 className="text-sm font-semibold text-gray-800 mb-4 uppercase tracking-wider">Customer</h2>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 font-bold">
                  JD
                </div>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">John Doe</p>
                  <p className="text-gray-500 text-xs">+971 50222131</p>
                </div>
              </div>
            </div>

            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gray-200 text-xs text-gray-500 uppercase">
                  <th className="py-3 font-medium">Item</th>
                  <th className="py-3 font-medium">Qty</th>
                  <th className="py-3 font-medium">Price</th>
                  <th className="py-3 font-medium text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {[
                  { name: "Chicken Sekuwa", qty: 1, price: 650, total: 650 },
                  { name: "Margherita Pizza", qty: 1, price: 850, total: 850 },
                  { name: "Momo (Steam)", qty: 1, price: 180, total: 180 }
                ].map((item, idx) => (
                  <tr key={idx}>
                    <td className="py-4 flex items-center gap-3">
                      <div className="w-10 h-10 rounded bg-gray-100 overflow-hidden flex-shrink-0">
                        <img src={`https://ui-avatars.com/api/?name=${item.name.charAt(0)}&background=random&color=fff`} className="w-full h-full object-cover" />
                      </div>
                      <span className="font-semibold text-gray-800">{item.name}</span>
                    </td>
                    <td className="py-4 text-gray-600">{item.qty}</td>
                    <td className="py-4 text-gray-600">NPR {item.price}</td>
                    <td className="py-4 text-right font-medium text-gray-900">NPR {item.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:col-span-1 space-y-6">
            <div className="bg-gray-50 rounded-xl p-6 border border-gray-100">
              <div className="space-y-4 text-sm mb-6">
                <div className="flex justify-between">
                  <span className="text-gray-500">Subtotal</span>
                  <span className="font-semibold text-gray-900">NPR 1,680</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Service Charge (10%)</span>
                  <span className="font-semibold text-gray-900">NPR 168</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Tax (13%)</span>
                  <span className="font-semibold text-gray-900">NPR 236</span>
                </div>
              </div>
              <div className="flex justify-between pt-4 border-t border-gray-200">
                <span className="font-bold text-gray-900 text-base">Total</span>
                <span className="font-bold text-gray-900 text-base">NPR 2,891</span>
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl p-6 border border-gray-100 space-y-4 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Paid</span>
                <span className="font-semibold text-gray-900">NPR 2,891</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Method</span>
                <span className="font-semibold text-gray-900">eSewa</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Status</span>
                <span className="font-semibold text-green-600">Completed</span>
              </div>
            </div>
          </div>

        </div>

        {/* Timeline Footer */}
        <div className="px-6 md:px-8 py-6 bg-gray-50 border-t border-gray-100 flex items-center justify-between overflow-x-auto gap-8">
          {[
            { label: 'Order Placed', time: '10:25 AM', done: true },
            { label: 'In Kitchen', time: '10:30 AM', done: true },
            { label: 'Served', time: '10:45 AM', done: true },
            { label: 'Completed', time: '10:50 AM', done: true }
          ].map((step, idx, arr) => (
            <div key={idx} className="flex-1 min-w-[120px] relative">
              <div className="flex flex-col items-center text-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center relative z-10 ${step.done ? 'bg-[#1E7B44] text-white' : 'bg-gray-200 text-gray-400'}`}>
                  <CheckCircle2 size={16} />
                </div>
                <p className={`text-sm font-semibold mt-2 ${step.done ? 'text-gray-900' : 'text-gray-400'}`}>{step.label}</p>
                <p className="text-xs text-gray-500 mt-0.5">{step.time}</p>
              </div>
              {idx !== arr.length - 1 && (
                <div className={`absolute top-4 left-1/2 w-full h-0.5 ${step.done ? 'bg-[#1E7B44]' : 'bg-gray-200'}`} style={{ width: 'calc(100% - 2rem)', left: 'calc(50% + 1rem)' }}></div>
              )}
            </div>
          ))}
        </div>

      </div>
    </motion.div>
  );
};

export default OrderDetails;
