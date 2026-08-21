import React from 'react';
import { motion } from 'framer-motion';


const Modal = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-end sm:items-center z-50">
      <motion.div 
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 50 }}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
      className="bg-[#1a1a1a] w-full h-[90vh] sm:h-auto sm:max-w-lg rounded-t-2xl sm:rounded-lg shadow-lg flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)]">
        <div className="flex justify-between items-center px-6 py-4 border-b border-b-[#333] min-h-[44px]">
          <h2 className="text-xl text-[#f5f5f5] font-semibold">{title}</h2>
          <button
            className="text-gray-500 text-3xl hover:text-gray-800 p-2 min-w-[44px] min-h-[44px] flex items-center justify-center"
            onClick={onClose}
          >
            &times;
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">
          {children}
        </div>
      </motion.div>
    </div>
  );
};

export default Modal;
