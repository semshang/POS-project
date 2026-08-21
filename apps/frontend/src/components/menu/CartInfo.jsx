import React, { useEffect, useRef } from "react";
import { Trash2, FileEdit } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { removeItem } from "../../redux/slices/cartSlice";

const CartInfo = () => {
  const cartData = useSelector((state) => state.cart);
  const scrollRef = useRef();
  const dispatch = useDispatch();

  useEffect(() => {
    if(scrollRef.current){
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth"
      });
    }
  }, [cartData]);

  const handleRemove = (itemId) => {
    dispatch(removeItem(itemId));
  };

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <div className="px-4 py-3 bg-white border-b border-gray-100 flex items-center justify-between shadow-sm z-10">
        <h1 className="text-sm font-bold text-gray-800 uppercase tracking-wider">
          Order Details
        </h1>
        <span className="bg-green-100 text-[#1E7B44] text-xs font-bold px-2 py-0.5 rounded-full">
          {cartData.length} items
        </span>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 bg-gray-50/50" ref={scrollRef}>
        {cartData.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
             <p className="text-gray-400 text-sm font-medium">Your cart is empty.</p>
             <p className="text-gray-400 text-xs mt-1">Select items from the menu to add them.</p>
          </div>
        ) : cartData.map((item) => {
          return (
            <div key={item.id} className="bg-white rounded-xl px-4 py-3 mb-3 border border-gray-100 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <h1 className="text-gray-800 font-bold text-sm line-clamp-1 flex-1 pr-2">
                  {item.name}
                </h1>
                <p className="text-[#1E7B44] font-semibold bg-green-50 px-2 py-0.5 rounded text-sm">
                  x{item.quantity}
                </p>
              </div>
              
              <div className="flex items-center justify-between mt-3">
                <div className="flex items-center gap-3">
                  <button onClick={() => handleRemove(item.id)} className="text-gray-400 hover:text-red-500 transition-colors p-1 bg-gray-50 hover:bg-red-50 rounded-md">
                    <Trash2 size={16} />
                  </button>
                  <button className="text-gray-400 hover:text-blue-500 transition-colors p-1 bg-gray-50 hover:bg-blue-50 rounded-md">
                    <FileEdit size={16} />
                  </button>
                </div>
                <p className="text-gray-900 text-base font-bold">₹{item.price}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CartInfo;
