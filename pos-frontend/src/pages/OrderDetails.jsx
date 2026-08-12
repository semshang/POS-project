import React, { useEffect } from "react";
import { motion } from "framer-motion";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Printer, Download, CheckCircle2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getOrderById } from "../https";
import Card from "../components/shared/Card";
import Button from "../components/shared/Button";

const OrderDetails = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  useEffect(() => {
    document.title = "POS | Order Details";
  }, []);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["order", id],
    queryFn: () => getOrderById(id),
    enabled: !!id
  });

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <p className="text-subtext font-medium">Loading order details...</p>
      </div>
    );
  }

  if (isError || !data?.data?.data) {
    return (
      <div className="h-full flex flex-col items-center justify-center space-y-4">
        <p className="text-danger font-medium">{error?.response?.data?.message || "Order not found"}</p>
        <Button title="Go Back" onPress={() => navigate(-1)} />
      </div>
    );
  }

  const order = data.data.data;
  const { customerDetails, items, bills, orderStatus, paymentMethod, paymentStatus, createdAt, room, roomNumber, orderType } = order;

  // Format date
  const orderDate = new Date(createdAt);
  const formattedDate = orderDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formattedTime = orderDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

  // Map backend statuses to timeline
  const getTimelineSteps = (status) => {
    const defaultSteps = [
      { label: 'Order Placed', time: formattedTime, done: true },
      { label: 'In Kitchen', time: '--', done: false },
      { label: 'Served', time: '--', done: false },
      { label: 'Completed', time: '--', done: false }
    ];

    if (status === "In Progress") {
      defaultSteps[1].done = true;
    } else if (status === "Ready") {
      defaultSteps[1].done = true;
    } else if (status === "Served") {
      defaultSteps[1].done = true;
      defaultSteps[2].done = true;
    } else if (status === "Completed") {
      defaultSteps[1].done = true;
      defaultSteps[2].done = true;
      defaultSteps[3].done = true;
    }

    return defaultSteps;
  };

  const timelineSteps = getTimelineSteps(orderStatus);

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
        <div className="p-6 md:p-8 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-h1 font-bold text-text tracking-tight">Order Details</h1>
            <div className="flex items-center gap-3 mt-2">
              <span className="text-text font-semibold">#{order._id.toString().slice(-5).toUpperCase()}</span>
              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${orderStatus === 'Completed' ? 'bg-successBg text-success' : 'bg-warningBg text-warning'}`}>
                {orderStatus}
              </span>
            </div>
            <p className="text-sm text-subtext mt-1">{orderType} {roomNumber ? `• Table/Room ${roomNumber}` : ''}</p>
            <p className="text-xs text-subtext/70 mt-0.5">{formattedDate} at {formattedTime}</p>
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

        <div className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          
          <div className="md:col-span-2 space-y-8">
            <div>
              <h2 className="text-sm font-semibold text-text mb-4 uppercase tracking-wider">Customer</h2>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-background flex items-center justify-center text-subtext font-bold">
                  {customerDetails?.name ? customerDetails.name.charAt(0).toUpperCase() : 'G'}
                </div>
                <div>
                  <p className="font-semibold text-text text-sm">{customerDetails?.name || 'Guest'}</p>
                  <p className="text-subtext text-xs">{customerDetails?.phone || 'N/A'}</p>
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
                {items.map((item, idx) => (
                  <tr key={idx}>
                    <td className="py-4 flex items-center gap-3">
                      <div className="w-10 h-10 rounded bg-background overflow-hidden flex-shrink-0">
                        <img src={`https://ui-avatars.com/api/?name=${item.name.charAt(0)}&background=random&color=fff`} className="w-full h-full object-cover" />
                      </div>
                      <span className="font-semibold text-text">{item.name}</span>
                    </td>
                    <td className="py-4 text-subtext">{item.quantity}</td>
                    <td className="py-4 text-subtext">NPR {item.pricePerQuantity}</td>
                    <td className="py-4 text-right font-medium text-text">NPR {item.price}</td>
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
                  <span className="font-semibold text-text">NPR {bills?.total || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-subtext">Tax & Service</span>
                  <span className="font-semibold text-text">NPR {bills?.tax || 0}</span>
                </div>
              </div>
              <div className="flex justify-between pt-4 border-t border-border">
                <span className="font-bold text-text text-base">Total</span>
                <span className="font-bold text-text text-base">NPR {bills?.totalWithTax || 0}</span>
              </div>
            </div>

            <div className="bg-background rounded-xl p-6 border border-border space-y-4 text-sm">
              <div className="flex justify-between">
                <span className="text-subtext">Payment Method</span>
                <span className="font-semibold text-text">{paymentMethod || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-subtext">Status</span>
                <span className={`font-semibold ${paymentStatus === 'Paid' ? 'text-success' : 'text-warning'}`}>{paymentStatus || 'Unpaid'}</span>
              </div>
            </div>
          </div>

        </div>

        <div className="px-6 md:px-8 py-6 bg-background border-t border-border flex items-center justify-between overflow-x-auto gap-8">
          {timelineSteps.map((step, idx, arr) => (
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
