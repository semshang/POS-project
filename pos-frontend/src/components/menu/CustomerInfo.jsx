import React, { useState } from "react";
import { useSelector } from "react-redux";
import { formatDate, getAvatarName } from "../../utils";

const CustomerInfo = () => {
  const [dateTime, setDateTime] = useState(new Date());
  const customerData = useSelector((state) => state.customer);

  return (
    <div className="flex items-center justify-between p-4 bg-gray-50/50">
      <div className="flex flex-col items-start gap-1">
        <h1 className="text-base text-gray-800 font-bold tracking-tight">
          {customerData.customerName || "Customer Name"}
        </h1>
        <p className="text-xs text-gray-500 font-medium bg-white px-2 py-1 rounded-md border border-gray-200">
          #{customerData.orderId || "N/A"} / Dine in
        </p>
        <p className="text-xs text-gray-400 font-medium mt-1">
          {formatDate(dateTime)}
        </p>
      </div>
      <div className="w-12 h-12 bg-yellow-100 text-yellow-700 flex items-center justify-center text-lg font-bold rounded-xl border border-yellow-200">
        {getAvatarName(customerData.customerName) || "CN"}
      </div>
    </div>
  );
};

export default CustomerInfo;
