import React from "react";
import { useQuery } from "@tanstack/react-query";
import { getMenuItems } from "../../https";

const PopularDishes = () => {
  const { data: menuItemsData, isLoading } = useQuery({
    queryKey: ["allMenuItems"],
    queryFn: async () => await getMenuItems(),
  });

  const popularDishes = menuItemsData?.data?.menuItems?.slice(0, 10) || [];
  const BASE_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:8000";

  return (
    <div className="mt-6 px-4 md:px-0 md:pr-6">
      <div className="bg-[#1a1a1a] w-full rounded-lg">
        <div className="flex justify-between items-center px-6 py-4">
          <h1 className="text-[#f5f5f5] text-lg font-semibold tracking-wide">
            Popular Dishes
          </h1>
          <a href="" className="text-[#025cca] text-sm font-semibold">
            View all
          </a>
        </div>

        <div className="overflow-y-scroll h-[680px] scrollbar-hide">
          {isLoading && <p className="text-white px-6">Loading...</p>}
          {!isLoading && popularDishes.length === 0 && (
             <p className="text-[#ababab] px-6 pb-4">No popular dishes yet.</p>
          )}
          {popularDishes.map((dish, index) => {
            return (
              <div
                key={dish._id}
                className="flex items-center gap-4 bg-[#1f1f1f] rounded-[15px] px-6 py-4 mt-4 mx-6"
              >
                <h1 className="text-[#f5f5f5] font-bold text-xl mr-4">{index + 1 < 10 ? `0${index + 1}` : index + 1}</h1>
                {dish.image ? (
                  <img
                    src={`${BASE_URL}${dish.image}`}
                    alt={dish.name}
                    className="w-[50px] h-[50px] rounded-full object-cover"
                  />
                ) : (
                  <div className="w-[50px] h-[50px] rounded-full bg-gray-600 flex items-center justify-center text-white font-bold text-xl">{dish.name.charAt(0)}</div>
                )}
                <div>
                  <h1 className="text-[#f5f5f5] font-semibold tracking-wide">{dish.name}</h1>
                  <p className="text-[#f5f5f5] text-sm font-semibold mt-1">
                    <span className="text-[#ababab]">Orders: </span>
                    {Math.floor(Math.random() * 200) + 50}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default PopularDishes;
