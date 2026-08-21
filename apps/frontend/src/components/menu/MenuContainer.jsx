import React, { useState, useEffect } from "react";
import { CheckCircle2, ShoppingCart, Plus, Minus } from "lucide-react";
import { useDispatch } from "react-redux";
import { addItems } from "../../redux/slices/cartSlice";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getCategories, getMenuItems } from "../../https";

const MenuContainer = () => {
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [itemCount, setItemCount] = useState(0);
  const [itemId, setItemId] = useState();
  const dispatch = useDispatch();

  const { data: categoriesData } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => await getCategories(),
    placeholderData: keepPreviousData,
  });

  const categories = categoriesData?.data?.categories || [];

  // Automatically select the first category once loaded
  useEffect(() => {
    if (categories.length > 0 && !selectedCategory) {
      setSelectedCategory(categories[0]);
    }
  }, [categories, selectedCategory]);

  const { data: menuItemsData } = useQuery({
    queryKey: ["menuItems", selectedCategory?._id],
    queryFn: async () => {
      if (!selectedCategory) return { data: { menuItems: [] } };
      return await getMenuItems(selectedCategory._id);
    },
    enabled: !!selectedCategory,
    placeholderData: keepPreviousData,
  });

  const menuItems = menuItemsData?.data?.menuItems || [];

  const increment = (id) => {
    setItemId(id);
    if (itemCount >= 4) return;
    setItemCount((prev) => prev + 1);
  };

  const decrement = (id) => {
    setItemId(id);
    if (itemCount <= 0) return;
    setItemCount((prev) => prev - 1);
  };

  const handleAddToCart = (item) => {
    if (itemCount === 0) return;

    const { name, price } = item;
    const newObj = { itemId: item._id, name, pricePerQuantity: price, quantity: itemCount, price: price * itemCount };

    dispatch(addItems(newObj));
    setItemCount(0);
  };

  const BASE_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:8000";

  return (
    <div className="flex flex-col h-full bg-gray-50/50 p-4">
      {/* Categories Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 mb-6">
        {categories.map((menu) => {
          const isSelected = selectedCategory?._id === menu._id;
          return (
            <div
              key={menu._id}
              onClick={() => {
                setSelectedCategory(menu);
                setItemId(0);
                setItemCount(0);
              }}
              className={`flex flex-col items-start justify-between p-4 rounded-xl cursor-pointer transition-all border-2
                ${isSelected ? "border-[#1E7B44] shadow-md scale-[1.02]" : "border-transparent shadow-sm hover:shadow-md"}`}
              style={{ backgroundColor: menu.bgColor || "#ffffff" }}
            >
              <div className="flex items-center justify-between w-full">
                <h1 className={`text-base md:text-lg font-bold ${isSelected || menu.bgColor ? 'text-white' : 'text-gray-800'}`}>
                  {menu.icon} {menu.name}
                </h1>
                {isSelected && (
                  <CheckCircle2 className="text-white" size={20} />
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="h-px bg-gray-200 mb-6 w-full" />

      {/* Items Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 overflow-y-auto pb-4">
        {menuItems.map((item) => {
          const isAvailable = item.isAvailable;
          const isCurrentItem = itemId === item._id;

          return (
            <div
              key={item._id}
              className={`flex flex-col justify-between p-4 bg-white rounded-xl shadow-sm border border-gray-100 transition-all ${
                !isAvailable ? "opacity-60 grayscale" : "hover:shadow-md hover:border-[#1E7B44]/30"
              }`}
            >
              <div className="flex flex-col gap-3">
                {item.image && (
                  <img
                    src={`${BASE_URL}${item.image}`}
                    alt={item.name}
                    className="w-full h-32 object-cover rounded-lg bg-gray-100"
                  />
                )}
                <div className="flex justify-between items-start gap-2">
                  <h1 className="text-gray-800 text-sm md:text-base font-bold line-clamp-2 leading-tight">
                    {item.name} {!isAvailable && <span className="text-red-500 text-xs block">(Out of Stock)</span>}
                  </h1>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-3">
                <div className="flex justify-between items-center">
                  <p className="text-gray-900 text-lg font-black">
                    ₹{item.price}
                  </p>
                  {isAvailable && (
                    <button
                      onClick={() => handleAddToCart(item)}
                      className="bg-[#1E7B44] hover:bg-green-800 text-white p-2 rounded-lg flex items-center justify-center transition-colors shadow-sm disabled:opacity-50"
                      disabled={!isCurrentItem || itemCount === 0}
                    >
                      <ShoppingCart size={18} />
                    </button>
                  )}
                </div>

                {isAvailable && (
                  <div className="flex items-center justify-between bg-gray-100 p-1.5 rounded-lg w-full">
                    <button
                      onClick={() => decrement(item._id)}
                      className="text-gray-600 hover:text-gray-900 bg-white hover:bg-gray-50 rounded-md p-1.5 shadow-sm transition-colors"
                    >
                      <Minus size={16} strokeWidth={3} />
                    </button>
                    <span className="text-gray-900 font-bold w-8 text-center">
                      {isCurrentItem ? itemCount : "0"}
                    </span>
                    <button
                      onClick={() => increment(item._id)}
                      className="text-gray-600 hover:text-gray-900 bg-white hover:bg-gray-50 rounded-md p-1.5 shadow-sm transition-colors"
                    >
                      <Plus size={16} strokeWidth={3} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MenuContainer;
