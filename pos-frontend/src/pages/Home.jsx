import React, { useEffect } from "react";

import Greetings from "../components/home/Greetings";
import { BsCashCoin } from "react-icons/bs";
import { GrInProgress } from "react-icons/gr";
import MiniCard from "../components/home/MiniCard";
import RecentOrders from "../components/home/RecentOrders";
import PopularDishes from "../components/home/PopularDishes";

const Home = () => {

    useEffect(() => {
      document.title = "POS | Home"
    }, [])

  return (
    <section className="bg-[#1f1f1f] min-h-[calc(100vh-5rem)] overflow-y-auto flex flex-col md:flex-row gap-3 pb-[calc(5rem+env(safe-area-inset-bottom))]">
      {/* Left Div */}
      <div className="flex-[3] w-full">
        <Greetings />
        <div className="flex flex-col sm:flex-row items-center w-full gap-3 px-4 md:px-8 mt-4 md:mt-8">
          <MiniCard title="Total Earnings" icon={<BsCashCoin />} number={512} footerNum={1.6} />
          <MiniCard title="In Progress" icon={<GrInProgress />} number={16} footerNum={3.6} />
        </div>
        <RecentOrders />
      </div>
      {/* Right Div */}
      <div className="flex-[2] w-full px-4 md:px-0">
        <PopularDishes />
      </div>

    </section>
  );
};

export default Home;
