import React, { useEffect, useState } from "react";
import Login from "../components/auth/Login";
import { motion } from "framer-motion";

const Auth = () => {
  useEffect(() => {
    document.title = "Paradise Inn | Login";
  }, []);

  return (
    <div className="h-screen w-full flex bg-[#FDFBF7] relative overflow-hidden font-sans">
      {/* Decorative background elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] rounded-full bg-[#C8A548]/10 blur-[120px]"></div>
        <div className="absolute top-[60%] -right-[10%] w-[60%] h-[60%] rounded-full bg-[#0B3B2E]/10 blur-[150px]"></div>
      </div>

      {/* Left Section - Graphic / Branding */}
      <div className="hidden lg:flex w-1/2 flex-col justify-between items-start p-12 relative z-10 bg-gradient-to-br from-[#0B3B2E] via-[#0B3B2E] to-[#062119] overflow-hidden border-r border-white/10">
        {/* Subtle pattern overlay */}
        <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] mix-blend-overlay"></div>
        
        {/* Mountain Graphic placeholder for Paradise Inn */}
        <div className="absolute bottom-0 right-0 w-full h-[60%] opacity-20 pointer-events-none">
          <svg viewBox="0 0 1440 320" className="absolute bottom-0 w-full h-full fill-current text-white object-cover" preserveAspectRatio="none">
            <path fillOpacity="1" d="M0,256L48,229.3C96,203,192,149,288,154.7C384,160,480,224,576,218.7C672,213,768,139,864,128C960,117,1056,171,1152,197.3C1248,224,1344,224,1392,224L1440,224L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
          </svg>
        </div>

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
          className="relative z-10 w-full max-w-lg"
        >
          <div className="relative flex justify-center items-center mt-20 w-full">
             <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white/10 blur-[100px] rounded-full w-64 h-64 pointer-events-none"></div>
             <img src="/PARADISE INN.png" alt="Paradise Inn Logo" className="relative z-10 h-48 w-auto object-contain mix-blend-screen scale-[1.8]" />
          </div>
        </motion.div>
        
        <div className="relative z-10 max-w-lg mb-12">
          <motion.h2 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-4xl md:text-5xl font-bold text-white mb-6 leading-tight"
          >
            Smart Hotel & <br/>
            <span className="text-[#C8A548]">Restaurant Management</span>
          </motion.h2>
        </div>
        
        {/* Footer */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.8 }}
          className="absolute bottom-6 left-12 text-white/40 text-xs z-10"
        >
          <p className="font-medium">Paradise Inn Kulekhani Pvt. Ltd.</p>
          <p>Hospitality Management System • Version 1.0</p>
        </motion.div>
      </div>

      {/* Right Section - Form */}
      <div className="w-full lg:w-1/2 h-full flex items-center justify-center p-6 sm:p-12 relative z-10">
        
        {/* Mobile Branding (Only visible on small screens) */}
        <div className="absolute top-6 left-6 lg:hidden flex items-center gap-2">
           <img src="/PARADISE INN.png" alt="Paradise Inn Logo" className="h-16 w-auto object-contain mix-blend-screen" />
        </div>

        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="w-full max-w-[620px] bg-white/70 backdrop-blur-xl rounded-[24px] shadow-[0_25px_60px_rgba(0,0,0,0.12)] border border-white/50 p-8 sm:p-10 relative overflow-hidden"
        >
          {/* Top accent line */}
          <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[#0B3B2E] to-[#C8A548]"></div>
          
          <div className="mb-8 text-center sm:text-left">
            <h1 className="text-3xl font-extrabold text-[#0B3B2E] mb-2 tracking-tight">
              Welcome Back
            </h1>
            <p className="text-gray-500 text-sm font-medium">
              Please enter your credentials to access the dashboard.
            </p>
          </div>

          <Login />
          
        </motion.div>
      </div>
    </div>
  );
};

export default Auth;
