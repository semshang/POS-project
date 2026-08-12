import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getCategories, getMenuItems, addMenuItem, updateMenuItem, deleteMenuItem } from "../https";
import { enqueueSnackbar } from "notistack";
import { Search, Edit, Trash2 } from "lucide-react";
import { usePermission } from "../hooks/usePermission";

const AdminMenu = () => {
  const [activeTab, setActiveTab] = useState("menu-items");
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  
  const [formData, setFormData] = useState({
    name: "", price: "", categoryId: "", isAvailable: true, image: null
  });

  const queryClient = useQueryClient();
  const { hasRole, hasPermission } = usePermission();

  useEffect(() => {
    document.title = "POS | Menu Management";
  }, []);

  const { data: categoriesData } = useQuery({ queryKey: ["categories"], queryFn: getCategories });
  const categories = categoriesData?.data?.categories || [];

  const { data: menuItemsData, isLoading } = useQuery({ queryKey: ["allMenuItems"], queryFn: () => getMenuItems() });
  const menuItems = menuItemsData?.data?.menuItems || [];

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleFileChange = (e) => {
    setFormData((prev) => ({ ...prev, image: e.target.files[0] }));
  };

  const addItemMutation = useMutation({
    mutationFn: addMenuItem,
    onSuccess: () => {
      queryClient.invalidateQueries(["allMenuItems"]);
      enqueueSnackbar("Item added successfully", { variant: "success" });
      setShowAddModal(false);
    },
    onError: () => enqueueSnackbar("Failed to add item", { variant: "error" })
  });

  const updateItemMutation = useMutation({
    mutationFn: updateMenuItem,
    onSuccess: () => {
      queryClient.invalidateQueries(["allMenuItems"]);
      enqueueSnackbar("Item updated successfully", { variant: "success" });
      setShowAddModal(false);
      setEditingItem(null);
    },
    onError: () => enqueueSnackbar("Failed to update item", { variant: "error" })
  });

  const deleteItemMutation = useMutation({
    mutationFn: deleteMenuItem,
    onSuccess: () => {
      queryClient.invalidateQueries(["allMenuItems"]);
      enqueueSnackbar("Item deleted successfully", { variant: "success" });
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = new FormData();
    data.append("name", formData.name);
    data.append("price", formData.price);
    data.append("categoryId", formData.categoryId);
    data.append("isAvailable", formData.isAvailable);
    if (formData.image instanceof File) {
      data.append("image", formData.image);
    }

    if (editingItem) {
      updateItemMutation.mutate({ id: editingItem._id, data });
    } else {
      addItemMutation.mutate(data);
    }
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      price: item.price,
      categoryId: item.categoryId?._id || item.categoryId || "",
      isAvailable: item.isAvailable,
      image: null
    });
    setShowAddModal(true);
  };

  const BASE_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:8000";

  const tabs = [
    { id: "categories", label: "Categories" },
    { id: "menu-items", label: "Menu Items" },
    { id: "combo-meals", label: "Combo Meals" },
    { id: "modifiers", label: "Modifiers" }
  ];

  const filteredItems = menuItems.filter(item => item.name.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="h-full flex flex-col bg-white rounded-xl shadow-sm border border-gray-100 relative"
    >
      {/* Header Area */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center p-6 border-b border-gray-100 gap-4">
        <h1 className="text-2xl font-bold text-gray-800 tracking-tight">Menu</h1>

        <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Search menu items..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1E7B44]/20 focus:border-[#1E7B44] transition-all"
            />
          </div>
          {hasPermission('FoodManagement', 'Create') && (
            <button 
              onClick={() => {
                setEditingItem(null);
                setFormData({ name: "", price: "", categoryId: categories[0]?._id || "", isAvailable: true, image: null });
                setShowAddModal(true);
              }}
              className="bg-[#1E7B44] hover:bg-green-800 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors shadow-sm whitespace-nowrap w-full sm:w-auto"
            >
              + Add Menu Item
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="px-6 border-b border-gray-100">
        <div className="flex items-center gap-6 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-4 text-sm font-semibold whitespace-nowrap transition-colors relative ${
                activeTab === tab.id ? "text-[#1E7B44]" : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab.label}
              {activeTab === tab.id && (
                <motion.div 
                  layoutId="active-tab-menu"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#1E7B44] rounded-t-full" 
                />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Table Area */}
      <div className="flex-1 overflow-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100 text-xs text-gray-500 font-semibold uppercase tracking-wider">
              <th className="py-4 px-6 font-medium">Item Name</th>
              <th className="py-4 px-6 font-medium">Category</th>
              <th className="py-4 px-6 font-medium">Price</th>
              <th className="py-4 px-6 font-medium">Status</th>
              <th className="py-4 px-6 font-medium">Availability</th>
              <th className="py-4 px-6 font-medium text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-sm">
            {isLoading ? (
              <tr>
                <td colSpan="6" className="py-8 text-center text-gray-500">Loading items...</td>
              </tr>
            ) : filteredItems.length > 0 ? (
              filteredItems.map((item) => (
                <tr key={item._id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-gray-100 overflow-hidden flex-shrink-0">
                        {item.image ? (
                          <img src={`${BASE_URL}${item.image}`} className="w-full h-full object-cover" alt={item.name} />
                        ) : (
                          <img src={`https://ui-avatars.com/api/?name=${item.name.charAt(0)}&background=random&color=fff`} className="w-full h-full object-cover" alt={item.name} />
                        )}
                      </div>
                      <span className="font-semibold text-gray-800">{item.name}</span>
                    </div>
                  </td>
                  <td className="py-4 px-6 text-gray-600">{item.categoryId?.name || "Uncategorized"}</td>
                  <td className="py-4 px-6 text-gray-600">NPR {item.price}</td>
                  <td className="py-4 px-6">
                    <span className={`font-semibold ${item.isAvailable ? 'text-green-600' : 'text-red-500'}`}>
                      {item.isAvailable ? 'Available' : 'Unavailable'}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                     <span className={`font-semibold ${item.isAvailable ? 'text-green-600' : 'text-gray-400'}`}>
                      {item.isAvailable ? 'In Stock' : 'Out of Stock'}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center justify-center gap-3">
                      {hasPermission('FoodManagement', 'Create') && (
                        <>
                          <button onClick={() => handleEdit(item)} className="text-gray-400 hover:text-[#1E7B44] transition-colors p-1">
                            <Edit size={16} />
                          </button>
                          <button onClick={() => { if(window.confirm('Delete item?')) deleteItemMutation.mutate(item._id) }} className="text-gray-400 hover:text-red-500 transition-colors p-1">
                            <Trash2 size={16} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" className="py-8 text-center text-gray-500">No menu items found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Modal */}
      {showAddModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden flex flex-col"
          >
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">{editingItem ? "Edit Item" : "Add Menu Item"}</h2>
              <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                &times;
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto max-h-[70vh]">
              <form id="menuForm" onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div>
                  <label className="text-sm font-semibold text-gray-700 block mb-1.5">Item Name</label>
                  <input required type="text" name="name" value={formData.name} onChange={handleInputChange} className="w-full bg-gray-50 text-gray-800 p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#1E7B44]/20 focus:border-[#1E7B44] transition-all" />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 block mb-1.5">Price (NPR)</label>
                  <input required type="number" name="price" value={formData.price} onChange={handleInputChange} className="w-full bg-gray-50 text-gray-800 p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#1E7B44]/20 focus:border-[#1E7B44] transition-all" />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 block mb-1.5">Category</label>
                  <select required name="categoryId" value={formData.categoryId} onChange={handleInputChange} className="w-full bg-gray-50 text-gray-800 p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#1E7B44]/20 focus:border-[#1E7B44] transition-all">
                    <option value="">Select Category</option>
                    {categories.map(cat => (
                      <option key={cat._id} value={cat._id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 block mb-1.5">Image {editingItem && <span className="text-gray-400 font-normal">(Leave blank to keep)</span>}</label>
                  <input type="file" accept="image/*" onChange={handleFileChange} className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100" />
                </div>
                <div className="flex items-center gap-3 mt-2">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" name="isAvailable" checked={formData.isAvailable} onChange={handleInputChange} className="sr-only peer" />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#1E7B44]"></div>
                  </label>
                  <span className="text-sm font-medium text-gray-700">Available / In Stock</span>
                </div>
              </form>
            </div>
            
            <div className="p-6 border-t border-gray-100 flex gap-3 bg-gray-50">
              <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 py-2.5 bg-white border border-gray-200 text-gray-700 font-semibold rounded-lg hover:bg-gray-100 transition-colors shadow-sm">
                Cancel
              </button>
              <button form="menuForm" type="submit" disabled={addItemMutation.isPending || updateItemMutation.isPending} className="flex-1 py-2.5 bg-[#1E7B44] text-white font-semibold rounded-lg shadow-sm hover:bg-green-800 transition-colors disabled:opacity-50">
                Save Item
              </button>
            </div>
          </motion.div>
        </div>
      )}

    </motion.div>
  );
};

export default AdminMenu;
