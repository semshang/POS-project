import { axiosWrapper } from "./axiosWrapper";

// API Endpoints

// Auth & Staff Endpoints
export const login = (data) => axiosWrapper.post("/api/user/login", data);
export const register = (data) => axiosWrapper.post("/api/user/register", data); // Add Staff
export const getUserData = () => axiosWrapper.get("/api/user");
export const logout = () => axiosWrapper.post("/api/user/logout");
export const getStaff = () => axiosWrapper.get("/api/user/staff");
export const updateStaff = ({ id, ...data }) => axiosWrapper.put(`/api/user/staff/${id}`, data);
export const deleteStaff = (id) => axiosWrapper.delete(`/api/user/staff/${id}`);
export const resetStaffPassword = ({ id, password }) => axiosWrapper.put(`/api/user/staff/${id}/reset-password`, { password });
export const toggleStaffStatus = (id) => axiosWrapper.put(`/api/user/staff/${id}/toggle-status`);

// Table Endpoints
export const addTable = (data) => axiosWrapper.post("/api/table/", data);
export const getTables = () => axiosWrapper.get("/api/table");
export const updateTable = ({ tableId, ...tableData }) =>
  axiosWrapper.put(`/api/table/${tableId}`, tableData);

// Payment Endpoints
export const getPayments = () => axiosWrapper.get("/api/payment/all");
export const createOrderRazorpay = (data) =>
  axiosWrapper.post("/api/payment/create-order", data);
export const verifyPaymentRazorpay = (data) =>
  axiosWrapper.post("/api/payment//verify-payment", data);

// Order Endpoints
export const addOrder = (data) => axiosWrapper.post("/api/order/", data);
export const getOrders = () => axiosWrapper.get("/api/order");
export const getOrderById = (id) => axiosWrapper.get(`/api/order/${id}`);
export const updateOrder = ({ id, ...data }) => axiosWrapper.put(`/api/order/${id}`, data);
export const updateOrderStatus = ({ orderId, orderStatus }) =>
  axiosWrapper.put(`/api/order/${orderId}`, { orderStatus });

// Category Endpoints
export const getCategories = () => axiosWrapper.get("/api/category");
export const addCategory = (data) => axiosWrapper.post("/api/category", data);
export const updateCategory = ({ id, ...data }) => axiosWrapper.put(`/api/category/${id}`, data);
export const deleteCategory = (id) => axiosWrapper.delete(`/api/category/${id}`);

// Menu Endpoints
export const getMenuItems = (categoryId) => {
  const url = categoryId ? `/api/menu?category=${categoryId}` : "/api/menu";
  return axiosWrapper.get(url);
};
export const addMenuItem = (data) => axiosWrapper.post("/api/menu", data, { headers: { 'Content-Type': 'multipart/form-data' } });
export const updateMenuItem = ({ id, data }) => axiosWrapper.put(`/api/menu/${id}`, data, { headers: { 'Content-Type': 'multipart/form-data' } });
export const deleteMenuItem = (id) => axiosWrapper.delete(`/api/menu/${id}`);

// Dashboard Endpoints
export const getDashboardSummary = (period) => axiosWrapper.get(`/api/dashboard?period=${period || 'today'}`);

// Room Endpoints
export const getRooms = () => axiosWrapper.get("/api/room");
export const addRoom = (data) => axiosWrapper.post("/api/room", data);
export const updateRoom = ({ id, ...data }) => axiosWrapper.put(`/api/room/${id}`, data);
export const deleteRoom = (id) => axiosWrapper.delete(`/api/room/${id}`);

// Reservation Endpoints
export const getReservations = () => axiosWrapper.get("/api/reservation");
export const createReservation = (data) => axiosWrapper.post("/api/reservation", data);
export const updateReservation = ({ id, ...data }) => axiosWrapper.put(`/api/reservation/${id}`, data);
export const deleteReservation = (id) => axiosWrapper.delete(`/api/reservation/${id}`);

// Inventory Endpoints
export const getInventoryProducts = () => axiosWrapper.get("/api/inventory");
export const addInventoryProduct = (data) => axiosWrapper.post("/api/inventory", data, { headers: { 'Content-Type': 'multipart/form-data' } });
export const updateInventoryProduct = ({ id, data }) => axiosWrapper.put(`/api/inventory/${id}`, data, { headers: { 'Content-Type': 'multipart/form-data' } });
export const deleteInventoryProduct = (id) => axiosWrapper.delete(`/api/inventory/${id}`);

// Customer Endpoints
export const getCustomers = () => axiosWrapper.get("/api/customer");
export const addCustomer = (data) => axiosWrapper.post("/api/customer", data);
export const updateCustomer = ({ id, ...data }) => axiosWrapper.put(`/api/customer/${id}`, data);
export const deleteCustomer = (id) => axiosWrapper.delete(`/api/customer/${id}`);

// Table Endpoints
export const getTables = () => axiosWrapper.get("/api/table");
export const addTable = (data) => axiosWrapper.post("/api/table", data);
export const updateTable = ({ id, ...data }) => axiosWrapper.put(`/api/table/${id}`, data);
export const deleteTable = (id) => axiosWrapper.delete(`/api/table/${id}`);

// Supplier Endpoints
export const getSuppliers = () => axiosWrapper.get("/api/supplier");
export const addSupplier = (data) => axiosWrapper.post("/api/supplier", data);
export const updateSupplier = ({ id, ...data }) => axiosWrapper.put(`/api/supplier/${id}`, data);
export const deleteSupplier = (id) => axiosWrapper.delete(`/api/supplier/${id}`);

// Purchase Endpoints
export const getPurchases = () => axiosWrapper.get("/api/purchase");
export const addPurchase = (data) => axiosWrapper.post("/api/purchase", data);
export const updatePurchase = ({ id, ...data }) => axiosWrapper.put(`/api/purchase/${id}`, data);
export const deletePurchase = (id) => axiosWrapper.delete(`/api/purchase/${id}`);

// Stock Movement Endpoints
export const getStockMovements = (productId = null) => {
  const url = productId ? `/api/stock-movement?productId=${productId}` : "/api/stock-movement";
  return axiosWrapper.get(url);
};
export const addStockMovement = (data) => axiosWrapper.post("/api/stock-movement", data);

// Report Endpoints
export const getReportsDashboard = (dateFilter) => axiosWrapper.get(`/api/reports/dashboard?dateFilter=${dateFilter || 'today'}`);
export const getReportsSales = (dateFilter) => axiosWrapper.get(`/api/reports/sales?dateFilter=${dateFilter || 'today'}`);
export const exportReportAPI = (type, format, dateFilter) => {
  // Return the raw axios promise, we will handle the blob in the component
  return axiosWrapper.get(`/api/reports/export?type=${type}&format=${format}&dateFilter=${dateFilter}`, {
    responseType: 'blob',
  });
};
