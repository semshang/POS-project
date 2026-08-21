import React from 'react';
import { Loader2 } from 'lucide-react';

const Button = ({
  title,
  variant = 'primary',
  size = 'medium',
  loading = false,
  disabled = false,
  className = '',
  textClassName = '',
  children,
  ...props
}) => {
  const getBackgroundColor = () => {
    if (disabled) return 'bg-border';
    switch (variant) {
      case 'primary': return 'bg-primary hover:bg-primaryDark';
      case 'secondary': return 'bg-surface hover:bg-gray-50';
      case 'outline': return 'bg-transparent';
      case 'glass-outline': return 'bg-transparent';
      case 'danger': return 'bg-danger hover:bg-red-600';
      default: return 'bg-primary hover:bg-primaryDark';
    }
  };

  const getTextColor = () => {
    if (disabled) return 'text-subtext';
    if (variant === 'outline') return 'text-text';
    if (variant === 'glass-outline') return 'text-primary';
    return 'text-white';
  };

  const getPadding = () => {
    switch (size) {
      case 'small': return 'py-2 px-4';
      case 'large': return 'py-[18px] px-8';
      default: return 'py-4 px-6';
    }
  };

  const getBorder = () => {
    if (variant === 'outline') return 'border border-border';
    if (variant === 'glass-outline') return 'border border-primary';
    return '';
  };

  return (
    <button
      disabled={disabled || loading}
      className={`flex flex-row items-center justify-center rounded-lg transition-all duration-200 active:scale-95 ${getBackgroundColor()} ${getPadding()} ${getBorder()} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className={`animate-spin ${getTextColor()}`} size={20} />
      ) : (
        <>
          {children}
          <span className={`text-h4 ${getTextColor()} ${children ? 'ml-3' : ''} ${textClassName}`}>
            {title}
          </span>
        </>
      )}
    </button>
  );
};

export default Button;
