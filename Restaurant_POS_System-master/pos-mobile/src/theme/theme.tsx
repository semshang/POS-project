import React, { createContext, useContext } from 'react';
import { colors } from '../styles/colors';

interface ThemeContextType {
  colors: typeof colors;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextType>({
  colors,
  isDark: false,
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <ThemeContext.Provider value={{ colors, isDark: false }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
