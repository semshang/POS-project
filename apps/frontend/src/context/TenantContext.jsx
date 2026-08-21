import React, { createContext, useContext, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { getOutletSettings } from "../https/index";
import { useSelector } from "react-redux";

const TenantContext = createContext(null);

export const TenantProvider = ({ children }) => {
  const { isAuth } = useSelector((state) => state.user);

  const { data, isLoading } = useQuery({
    queryKey: ["tenantSettings"],
    queryFn: async () => {
      const res = await getOutletSettings();
      return res.data?.data;
    },
    enabled: isAuth, // Only fetch if user is logged in
    staleTime: Infinity, // Settings rarely change, keep cached
  });

  useEffect(() => {
    if (data?.theme) {
      const root = document.documentElement;
      if (data.theme.primaryColor) {
        root.style.setProperty("--primary-color", data.theme.primaryColor);
        // Also set tailwind arbitrary variables if needed or override global styles
      }
      if (data.theme.secondaryColor) {
        root.style.setProperty("--secondary-color", data.theme.secondaryColor);
      }
    }
  }, [data]);

  return (
    <TenantContext.Provider value={{ settings: data, isLoading }}>
      {children}
    </TenantContext.Provider>
  );
};

export const useTenant = () => {
  const context = useContext(TenantContext);
  if (context === undefined) {
    throw new Error("useTenant must be used within a TenantProvider");
  }
  return context;
};
