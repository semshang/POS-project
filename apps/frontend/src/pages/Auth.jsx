import React, { useEffect, useState } from "react";
import Login from "../components/auth/Login";
import { motion } from "framer-motion";

const Auth = () => {
  useEffect(() => {
    document.title = "POS | Login";
  }, []);

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-primaryDark font-inter relative overflow-x-hidden">
      
      {/* Container matching mobile scroll content padding */}
      <div className="w-full max-w-[480px] px-6 py-8 flex flex-col items-center z-10">
        
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="w-full flex flex-col items-center mb-10"
        >
          {/* Logo can be generic platform logo or null */}
          <div className="w-[120px] h-[120px] bg-primary/20 rounded-full flex items-center justify-center mb-6">
            <span className="text-4xl text-primary font-bold">POS</span>
          </div>
          <h2 className="text-h3 text-white font-normal mb-1">Welcome to</h2>
          <h1 className="text-[32px] font-bold text-white leading-tight text-center">Multi-Tenant<br/>POS System</h1>
          <p className="text-body2 text-white/80 mt-3">Please sign in to access your resort.</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="w-full"
        >
          <Login />
        </motion.div>

        {/* Footer */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="mt-12 w-full flex flex-col items-center"
        >
          <div className="flex items-center w-full mb-6">
            <div className="flex-1 h-[1px] bg-white/10"></div>
            <span className="px-4 text-[10px] text-white/50 tracking-widest uppercase">SECURE LOGIN</span>
            <div className="flex-1 h-[1px] bg-white/10"></div>
          </div>
          <p className="text-[11px] text-white/50 mb-1">© 2024 Point of Sale Platform</p>
          <p className="text-[11px] text-white/50">All rights reserved.</p>
        </motion.div>

      </div>
    </div>
  );
};

export default Auth;
