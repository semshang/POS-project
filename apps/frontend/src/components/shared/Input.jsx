import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

const Input = ({
  label,
  error,
  variant = 'default',
  leftIcon,
  isPassword,
  className = '',
  containerClassName = '',
  ...props
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const isGlass = variant === 'glass';
  const isInputPasswordType = isPassword && !showPassword;

  return (
    <div className={`mb-4 ${containerClassName}`}>
      {label && (
        <label className={`block mb-2 text-body2 ${isGlass ? 'text-white font-medium' : 'text-text'}`}>
          {label}
        </label>
      )}

      <div
        className={`flex items-center border overflow-hidden transition-colors duration-200
          ${isGlass ? 'bg-white/10 rounded-xl' : 'bg-background rounded-lg'}
          ${error ? 'border-danger' : isFocused ? (isGlass ? 'border-success' : 'border-primary') : (isGlass ? 'border-white/10' : 'border-border')}
        `}
      >
        {leftIcon && (
          <div className="pl-4 pr-2 flex items-center justify-center">
            {leftIcon}
          </div>
        )}

        <input
          type={isInputPasswordType ? 'password' : 'text'}
          onFocus={(e) => {
            setIsFocused(true);
            if (props.onFocus) props.onFocus(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            if (props.onBlur) props.onBlur(e);
          }}
          className={`flex-1 p-[14px] text-body1 outline-none w-full bg-transparent
            ${isGlass ? 'text-white py-4 placeholder:text-white/50' : 'text-text placeholder:text-subtext'}
            ${className}
          `}
          {...props}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="px-4 flex items-center justify-center focus:outline-none"
          >
            {showPassword ? (
              <EyeOff className={isGlass ? 'text-white/70' : 'text-subtext'} size={20} />
            ) : (
              <Eye className={isGlass ? 'text-white/70' : 'text-subtext'} size={20} />
            )}
          </button>
        )}
      </div>

      {error && <span className="text-caption text-danger mt-1 block">{error}</span>}
    </div>
  );
};

export default Input;
