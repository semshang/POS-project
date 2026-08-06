import React from 'react';

const Card = ({ children, className = '', ...props }) => {
  return (
    <div
      className={`bg-surface rounded-xl p-4 shadow-[0_3px_8px_rgba(0,0,0,0.08)] mb-4 border border-border ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export default Card;
