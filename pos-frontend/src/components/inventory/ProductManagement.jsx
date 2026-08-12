import React, { useState, useRef } from "react";
import { usePermission } from "../../hooks/usePermission";
import { Plus, Edit, Trash2, Copy, Archive, Search, Loader2, Info, ArrowUpRight, ArrowDownRight, History, Image as ImageIcon, X } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getInventoryProducts, addInventoryProduct, updateInventoryProduct, deleteInventoryProduct, getCategories, getSuppliers, addCategory, updateCategory, deleteCategory } from "../../https";
import { axiosWrapper } from "../../https/axiosWrapper";
import { enqueueSnackbar } from "notistack";
import Modal from "../../components/shared/Modal";

export const backendUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:8000";
const getImg = (path) => path ? `${backendUrl}${path}` : null;

const ProductManagement = () => {
  const { hasRole, hasPermission } = usePermission();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState("All");
  
  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [stockModal, setStockModal] = useState({ isOpen: false, type: "", product: null, quantity: 0, notes: "" });
  const [detailsModal, setDetailsModal] = useState({ isOpen: false, product: null, history: [] });
  const [categoryModal, setCategoryModal] = useState({ isOpen: false, editing: null });

  const [editingProduct, setEditingProduct] = useState(null);
  const fileInputRef = useRef(null);

  const { data: productsData, isLoading } = useQuery({ queryKey: ["inventory"], queryFn: getInventoryProducts });
  const { data: categoriesData } = useQuery({ queryKey: ["categories"], queryFn: getCategories });
  const { data: suppliersData } = useQuery({ queryKey: ["suppliers"], queryFn: getSuppliers });

  const products = productsData?.data?.data || [];
  const categories = categoriesData?.data?.categories || categoriesData?.data?.data || [];
  const suppliers = suppliersData?.data?.data || [];

  const [formData, setFormData] = useState({
    name: "", sku: "", barcode: "", description: "", category: "", unit: "Kg", quantity: 0, minStockLevel: 10, price: 0, purchaseCost: 0, supplier: "", expiryDate: "", isArchived: false, imageFile: null, imagePreview: null
  });

  const [catFormData, setCatFormData] = useState({ name: "", icon: "🍲", bgColor: "#1E7B44", isDisabled: false });

  // Mutations
  const createMutation = useMutation({
    mutationFn: addInventoryProduct,
    onSuccess: () => {
      queryClient.invalidateQueries(["inventory"]);
      enqueueSnackbar("Product added successfully!", { variant: "success" });
      setIsModalOpen(false);
    }
  });

  const updateMutation = useMutation({
    mutationFn: updateInventoryProduct,
    onSuccess: () => {
      queryClient.invalidateQueries(["inventory"]);
      enqueueSnackbar("Product updated successfully!", { variant: "success" });
      setIsModalOpen(false);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: deleteInventoryProduct,
    onSuccess: () => {
      queryClient.invalidateQueries(["inventory"]);
      enqueueSnackbar("Product deleted!", { variant: "info" });
      setDetailsModal({ isOpen: false, product: null, history: [] });
    }
  });

  const stockMutation = useMutation({
    mutationFn: async ({ id, type, data }) => axiosWrapper.post(`/api/inventory/${id}/${type}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries(["inventory"]);
      enqueueSnackbar("Stock updated successfully!", { variant: "success" });
      setStockModal({ isOpen: false, type: "", product: null, quantity: 0, notes: "" });
      if (detailsModal.isOpen && detailsModal.product) {
        fetchHistory(detailsModal.product._id);
      }
    },
    onError: (err) => enqueueSnackbar(err?.response?.data?.message || "Failed to update stock", { variant: "error" })
  });

  const categoryMutation = useMutation({
    mutationFn: (data) => data.id ? updateCategory({ id: data.id, ...data }) : addCategory(data),
    onSuccess: (res) => {
      queryClient.invalidateQueries(["categories"]);
      enqueueSnackbar("Category saved!", { variant: "success" });
      if (!catFormData.id && res.data?.category?._id) {
         setFormData(prev => ({...prev, category: res.data.category._id}));
      }
      setCategoryModal({ isOpen: false, editing: null });
    }
  });
  
  const deleteCategoryMutation = useMutation({
    mutationFn: deleteCategory,
    onSuccess: () => {
      queryClient.invalidateQueries(["categories"]);
      enqueueSnackbar("Category deleted!", { variant: "info" });
      setCategoryModal({ isOpen: false, editing: null });
    },
    onError: (err) => enqueueSnackbar(err?.response?.data?.message || "Cannot delete category", { variant: "error" })
  });

  const handleOpenModal = (product = null, duplicate = false) => {
    if (product) {
      setEditingProduct(duplicate ? null : product);
      setFormData({
        name: duplicate ? `${product.name} (Copy)` : product.name,
        sku: duplicate ? "" : product.sku,
        barcode: duplicate ? "" : product.barcode || "",
        description: product.description || "",
        category: product.category?._id || "",
        unit: product.unit || "Kg",
        quantity: duplicate ? 0 : product.quantity,
        minStockLevel: product.minStockLevel || 10,
        price: product.price || 0,
        purchaseCost: product.purchaseCost || 0,
        supplier: product.supplier?._id || "",
        expiryDate: product.expiryDate ? product.expiryDate.split("T")[0] : "",
        isArchived: duplicate ? false : product.isArchived,
        imageFile: null,
        imagePreview: duplicate ? null : getImg(product.image)
      });
    } else {
      setEditingProduct(null);
      setFormData({ name: "", sku: "", barcode: "", description: "", category: "", unit: "Kg", quantity: 0, minStockLevel: 10, price: 0, purchaseCost: 0, supplier: "", expiryDate: "", isArchived: false, imageFile: null, imagePreview: null });
    }
    setIsModalOpen(true);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData(prev => ({ ...prev, imageFile: file, imagePreview: URL.createObjectURL(file) }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const submitData = new FormData();
    Object.keys(formData).forEach(key => {
      if (key !== 'imageFile' && key !== 'imagePreview') {
        submitData.append(key, formData[key]);
      }
    });
    if (formData.imageFile) {
      submitData.append('image', formData.imageFile);
    }

    if (editingProduct) {
      updateMutation.mutate({ id: editingProduct._id, data: submitData });
    } else {
      createMutation.mutate(submitData);
    }
  };

  const handleStockSubmit = (e) => {
    e.preventDefault();
    stockMutation.mutate({ 
      id: stockModal.product._id, 
      type: stockModal.type === "Add" ? "add-stock" : "reduce-stock",
      data: { quantity: stockModal.quantity, notes: stockModal.notes }
    });
  };

  const handleCategorySubmit = (e) => {
    e.preventDefault();
    categoryMutation.mutate(catFormData);
  };

  const fetchHistory = async (id) => {
    try {
      const res = await axiosWrapper.get(`/api/inventory/${id}/history`);
      setDetailsModal(prev => ({ ...prev, history: res.data.data }));
    } catch (e) {
      console.error(e);
    }
  };

  const openDetails = (product) => {
    setDetailsModal({ isOpen: true, product, history: [] });
    fetchHistory(product._id);
  };

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (p.barcode && p.barcode.toLowerCase().includes(searchQuery.toLowerCase())) ||
                          (p.category?.name && p.category.name.toLowerCase().includes(searchQuery.toLowerCase()));
    
    if (!matchesSearch) return false;
    if (filter === "All") return true;
    if (filter === "In Stock") return p.status === "In Stock";
    if (filter === "Low Stock") return p.status === "Low Stock";
    if (filter === "Out of Stock") return p.status === "Out of Stock";
    if (filter === "Expiring Soon") {
      if (!p.expiryDate) return false;
      const thirtyDays = new Date();
      thirtyDays.setDate(thirtyDays.getDate() + 30);
      return new Date(p.expiryDate) <= thirtyDays && new Date(p.expiryDate) >= new Date();
    }
    return true;
  });

  return (
    <div className="h-full flex flex-col p-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <h2 className="text-xl font-bold text-gray-800">Product Management</h2>
        
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="px-3 py-2 border rounded-lg text-sm outline-none focus:border-[#1E7B44]">
            <option value="All">All Items</option>
            <option value="In Stock">In Stock</option>
            <option value="Low Stock">Low Stock</option>
            <option value="Out of Stock">Out of Stock</option>
            <option value="Expiring Soon">Expiring Soon</option>
          </select>

          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
            <input type="text" placeholder="Search name, barcode..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#1E7B44]" />
          </div>
          <button onClick={() => {
            setCatFormData({ name: "", icon: "🍲", bgColor: "#1E7B44", isDisabled: false });
            setCategoryModal({ isOpen: true, editing: null });
          }} className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm font-bold shadow-sm hover:bg-gray-200 flex items-center gap-2">
            Categories
          </button>
          <button onClick={() => handleOpenModal()} className="bg-[#1E7B44] text-white px-4 py-2 rounded-lg text-sm font-bold shadow-sm hover:bg-green-800 flex items-center gap-2 whitespace-nowrap">
            <Plus size={16} /> Add Product
          </button>
        </div>
      </div>

      <div className="flex-1 bg-white border border-gray-100 rounded-xl shadow-sm overflow-auto">
        {isLoading ? (
          <div className="flex justify-center p-8"><Loader2 className="animate-spin text-gray-400" /></div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-50 sticky top-0 z-10">
              <tr className="text-xs font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-100">
                <th className="py-4 px-6 w-16">Image</th>
                <th className="py-4 px-6">Product</th>
                <th className="py-4 px-6">Category</th>
                <th className="py-4 px-6">Stock</th>
                <th className="py-4 px-6">Status</th>
                <th className="py-4 px-6 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {filteredProducts.map((p) => (
                <tr key={p._id} className={`hover:bg-gray-50/50 transition-colors ${p.isArchived ? "opacity-50" : ""}`}>
                  <td className="py-4 px-6">
                    {p.image ? (
                       <img src={getImg(p.image)} alt={p.name} className="w-10 h-10 object-cover rounded-lg border border-gray-200" />
                    ) : (
                       <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center border border-gray-200">
                          <ImageIcon size={16} className="text-gray-400" />
                       </div>
                    )}
                  </td>
                  <td className="py-4 px-6 font-bold text-gray-800">
                    <p>{p.name}</p>
                    <p className="text-xs font-normal text-gray-400">{p.barcode ? `BC: ${p.barcode}` : p.sku ? `SKU: ${p.sku}` : ""}</p>
                  </td>
                  <td className="py-4 px-6 text-gray-600">
                    <span className="inline-flex items-center gap-1"><span className="text-lg">{p.category?.icon}</span> {p.category?.name}</span>
                  </td>
                  <td className="py-4 px-6">
                    <p className="font-bold text-gray-900">{p.quantity} <span className="text-xs text-gray-500 font-normal">{p.unit}</span></p>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`px-2 py-1 rounded text-[11px] font-bold ${
                      p.isArchived ? "bg-gray-200 text-gray-600" :
                      p.status === "In Stock" ? "bg-green-100 text-green-800" :
                      p.status === "Low Stock" ? "bg-orange-100 text-orange-800" :
                      "bg-red-100 text-red-800"
                    }`}>
                      {p.isArchived ? "Archived" : p.status}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center justify-center gap-2">
                      <button onClick={() => openDetails(p)} className="text-indigo-500 hover:text-indigo-700 p-1 bg-indigo-50 rounded" title="Details"><Info size={16} /></button>
                      <button onClick={() => setStockModal({ isOpen: true, type: "Add", product: p, quantity: 1, notes: "" })} className="text-green-600 hover:text-green-800 p-1 bg-green-50 rounded" title="Add Stock"><ArrowUpRight size={16} /></button>
                      <button onClick={() => setStockModal({ isOpen: true, type: "Reduce", product: p, quantity: 1, notes: "" })} className="text-orange-500 hover:text-orange-700 p-1 bg-orange-50 rounded" title="Reduce Stock"><ArrowDownRight size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Details Modal */}
      <Modal isOpen={detailsModal.isOpen} onClose={() => setDetailsModal({ isOpen: false, product: null, history: [] })} title="Inventory Details">
        {detailsModal.product && (
          <div className="space-y-6">
            <div className="flex gap-4">
               {detailsModal.product.image ? (
                 <img src={getImg(detailsModal.product.image)} alt={detailsModal.product.name} className="w-24 h-24 object-cover rounded-xl shadow-sm border border-gray-100" />
               ) : (
                 <div className="w-24 h-24 bg-gray-100 rounded-xl flex items-center justify-center border border-gray-200">
                    <ImageIcon size={32} className="text-gray-400" />
                 </div>
               )}
               <div>
                  <h3 className="text-xl font-bold text-gray-900">{detailsModal.product.name}</h3>
                  <p className="text-gray-500 text-sm">{detailsModal.product.category?.name || "N/A"}</p>
                  <div className="mt-2 flex gap-2">
                     <span className={`px-2 py-1 rounded text-xs font-bold ${detailsModal.product.status === "Out of Stock" ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800"}`}>
                        {detailsModal.product.status}
                     </span>
                     <span className="px-2 py-1 rounded text-xs font-bold bg-gray-100 text-gray-800">
                        {detailsModal.product.quantity} {detailsModal.product.unit}
                     </span>
                  </div>
               </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm bg-gray-50 p-4 rounded-lg">
              <div>
                <p className="text-gray-500 text-xs">Minimum Stock Level</p>
                <p className="font-semibold text-gray-800">{detailsModal.product.minStockLevel} {detailsModal.product.unit}</p>
              </div>
              <div>
                <p className="text-gray-500 text-xs">Purchase Price</p>
                <p className="font-semibold text-gray-800">NPR {detailsModal.product.purchaseCost}</p>
              </div>
              <div>
                <p className="text-gray-500 text-xs">Selling Price</p>
                <p className="font-semibold text-gray-800">NPR {detailsModal.product.price || 0}</p>
              </div>
            </div>

            <div className="flex gap-2">
              <button onClick={() => { setDetailsModal(p=>({...p, isOpen:false})); handleOpenModal(detailsModal.product); }} className="flex-1 bg-blue-50 text-blue-600 py-2 rounded-lg font-bold hover:bg-blue-100 flex items-center justify-center gap-2">
                <Edit size={16}/> Edit Item
              </button>
              <button onClick={() => { if(window.confirm('Delete this product completely?')) deleteMutation.mutate(detailsModal.product._id); }} className="flex-1 bg-red-50 text-red-600 py-2 rounded-lg font-bold hover:bg-red-100 flex items-center justify-center gap-2">
                <Trash2 size={16}/> Delete Item
              </button>
            </div>

            <div>
              <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2"><History size={16}/> Inventory History</h3>
              <div className="max-h-48 overflow-y-auto space-y-2 pr-2 hide-scrollbar">
                {detailsModal.history.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-4">No history records found.</p>
                ) : (
                  detailsModal.history.map((h, i) => (
                    <div key={i} className="flex justify-between items-center bg-gray-50 p-3 rounded-lg text-sm">
                      <div>
                        <p className="font-bold text-gray-800">{h.action} <span className={h.quantityChange > 0 ? "text-green-600" : "text-red-600"}>{h.quantityChange > 0 ? "+" : ""}{h.quantityChange}</span></p>
                        <p className="text-xs text-gray-500">{h.notes} • By {h.user?.name || "Unknown"}</p>
                      </div>
                      <p className="text-xs text-gray-400 text-right">{new Date(h.createdAt).toLocaleDateString()}<br/>{new Date(h.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Add / Reduce Stock Modal */}
      <Modal isOpen={stockModal.isOpen} onClose={() => setStockModal({ isOpen: false, type: "", product: null, quantity: 0, notes: "" })} title={`${stockModal.type} Stock`}>
        <form onSubmit={handleStockSubmit} className="space-y-4">
          <p className="text-sm text-gray-600">Current Stock: <span className="font-bold text-gray-900">{stockModal.product?.quantity} {stockModal.product?.unit}</span></p>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Quantity to {stockModal.type}</label>
            <input type="number" min="1" step="0.01" required value={stockModal.quantity} onChange={e => setStockModal({...stockModal, quantity: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg text-sm focus:border-[#1E7B44] outline-none" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Notes (Optional)</label>
            <input type="text" placeholder={`e.g., ${stockModal.type === "Add" ? "Purchased new batch" : "Used in kitchen"}`} value={stockModal.notes} onChange={e => setStockModal({...stockModal, notes: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm focus:border-[#1E7B44] outline-none" />
          </div>
          <button type="submit" className={`w-full text-white py-2 rounded-lg font-bold transition-colors ${stockModal.type === "Add" ? "bg-green-600 hover:bg-green-700" : "bg-orange-500 hover:bg-orange-600"}`}>
            {stockMutation.isPending ? <Loader2 className="animate-spin mx-auto" /> : `Confirm ${stockModal.type}`}
          </button>
        </form>
      </Modal>

      {/* Category Management Modal */}
      <Modal isOpen={categoryModal.isOpen} onClose={() => setCategoryModal({ isOpen: false, editing: null })} title="Manage Categories">
         <div className="space-y-6">
            <form onSubmit={handleCategorySubmit} className="flex gap-2 items-end">
               <div className="flex-1">
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Name *</label>
                  <input type="text" required value={catFormData.name} onChange={e => setCatFormData({...catFormData, name: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm outline-none" />
               </div>
               <div className="w-16">
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Icon</label>
                  <input type="text" value={catFormData.icon} onChange={e => setCatFormData({...catFormData, icon: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm outline-none text-center" />
               </div>
               <button type="submit" className="bg-[#1E7B44] text-white px-4 py-2 rounded-lg text-sm font-bold h-[38px] hover:bg-green-800">
                  {categoryMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : catFormData.id ? "Update" : "Add"}
               </button>
               {catFormData.id && (
                  <button type="button" onClick={() => setCatFormData({ name: "", icon: "🍲", bgColor: "#1E7B44", isDisabled: false })} className="bg-gray-100 text-gray-600 px-4 py-2 rounded-lg text-sm font-bold h-[38px] hover:bg-gray-200">
                     Cancel
                  </button>
               )}
            </form>

            <div className="max-h-64 overflow-y-auto space-y-2 border border-gray-100 rounded-lg p-2">
               {categories.map(c => (
                  <div key={c._id} className={`flex justify-between items-center p-3 rounded-lg border ${c.isDisabled ? 'bg-gray-50 border-gray-100' : 'bg-white border-gray-200 shadow-sm'}`}>
                     <div className="flex items-center gap-3">
                        <span className="text-xl">{c.icon}</span>
                        <span className={`font-semibold ${c.isDisabled ? 'text-gray-400 line-through' : 'text-gray-800'}`}>{c.name}</span>
                     </div>
                     <div className="flex items-center gap-2">
                        <button onClick={() => {
                           categoryMutation.mutate({ id: c._id, isDisabled: !c.isDisabled });
                        }} className="text-xs px-2 py-1 rounded bg-gray-100 text-gray-600 hover:bg-gray-200 font-semibold">
                           {c.isDisabled ? 'Enable' : 'Disable'}
                        </button>
                        <button onClick={() => setCatFormData({ id: c._id, name: c.name, icon: c.icon, bgColor: c.bgColor, isDisabled: c.isDisabled })} className="text-blue-500 p-1 hover:bg-blue-50 rounded">
                           <Edit size={16} />
                        </button>
                        <button onClick={() => { if(window.confirm('Delete category?')) deleteCategoryMutation.mutate(c._id); }} className="text-red-500 p-1 hover:bg-red-50 rounded">
                           <Trash2 size={16} />
                        </button>
                     </div>
                  </div>
               ))}
            </div>
         </div>
      </Modal>

      {/* Main Form Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingProduct ? "Edit Product" : "Add Product"}>
        <form onSubmit={handleSubmit} className="space-y-4">
          
          <div className="flex justify-center mb-4">
             <div className="relative">
                <div className="w-24 h-24 rounded-xl border-2 border-dashed border-gray-300 flex items-center justify-center bg-gray-50 overflow-hidden group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                   {formData.imagePreview ? (
                      <img src={formData.imagePreview} alt="Preview" className="w-full h-full object-cover" />
                   ) : (
                      <div className="text-center">
                         <ImageIcon size={24} className="mx-auto text-gray-400 mb-1" />
                         <span className="text-[10px] text-gray-500 font-semibold">Upload Image</span>
                      </div>
                   )}
                   {formData.imagePreview && (
                      <div className="absolute inset-0 bg-black/40 hidden group-hover:flex items-center justify-center transition-all">
                         <Edit size={20} className="text-white" />
                      </div>
                   )}
                </div>
                {formData.imagePreview && (
                   <button type="button" onClick={(e) => { e.stopPropagation(); setFormData(p => ({...p, imageFile: null, imagePreview: null})); fileInputRef.current.value = ""; }} className="absolute -top-2 -right-2 bg-white text-red-500 border border-red-100 rounded-full p-1 shadow-sm hover:bg-red-50">
                      <X size={14} />
                   </button>
                )}
             </div>
             <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageChange} className="hidden" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 md:col-span-1">
              <label className="block text-xs font-semibold text-gray-600 mb-1">Item Name *</label>
              <input type="text" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm focus:border-[#1E7B44] outline-none" />
            </div>
            <div className="col-span-2 md:col-span-1">
              <label className="block text-xs font-semibold text-gray-600 mb-1">Category *</label>
              <div className="flex gap-2">
                 <select required value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} className="flex-1 px-3 py-2 border rounded-lg text-sm focus:border-[#1E7B44] outline-none">
                   <option value="">Select Category...</option>
                   {categories.filter(c => !c.isDisabled || c._id === formData.category).map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                 </select>
                 <button type="button" onClick={() => { setCatFormData({ name: "", icon: "🍲", bgColor: "#1E7B44", isDisabled: false }); setCategoryModal({ isOpen: true, editing: null }); }} className="bg-gray-100 text-gray-600 px-3 py-2 rounded-lg hover:bg-gray-200 border border-gray-200">
                    <Plus size={16} />
                 </button>
              </div>
            </div>

            <div className="col-span-2 md:col-span-1">
              <label className="block text-xs font-semibold text-gray-600 mb-1">Unit</label>
              <select value={formData.unit} onChange={e => setFormData({...formData, unit: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm focus:border-[#1E7B44] outline-none">
                {["Kg", "Gram", "Liter", "ml", "Piece", "Bottle", "Packet", "Box", "Tray", "Dozen"].map(u => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </div>
            {!editingProduct && (
              <div className="col-span-2 md:col-span-1">
                <label className="block text-xs font-semibold text-gray-600 mb-1">Initial Quantity *</label>
                <input type="number" min="0" step="0.01" required value={formData.quantity} onChange={e => setFormData({...formData, quantity: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg text-sm focus:border-[#1E7B44] outline-none" />
              </div>
            )}
            <div className="col-span-2 md:col-span-1">
              <label className="block text-xs font-semibold text-gray-600 mb-1">Minimum Stock Level *</label>
              <input type="number" min="0" step="0.01" required value={formData.minStockLevel} onChange={e => setFormData({...formData, minStockLevel: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg text-sm focus:border-[#1E7B44] outline-none" />
            </div>
            
            <div className="col-span-2 md:col-span-1">
              <label className="block text-xs font-semibold text-gray-600 mb-1">Purchase Price (NPR)</label>
              <input type="number" min="0" step="0.01" value={formData.purchaseCost} onChange={e => setFormData({...formData, purchaseCost: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg text-sm focus:border-[#1E7B44] outline-none" />
            </div>
            <div className="col-span-2 md:col-span-1">
              <label className="block text-xs font-semibold text-gray-600 mb-1">Selling Price (Optional)</label>
              <input type="number" min="0" step="0.01" value={formData.price} onChange={e => setFormData({...formData, price: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg text-sm focus:border-[#1E7B44] outline-none" />
            </div>

            <div className="col-span-2 md:col-span-1">
              <label className="block text-xs font-semibold text-gray-600 mb-1">Supplier</label>
              <select value={formData.supplier} onChange={e => setFormData({...formData, supplier: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm focus:border-[#1E7B44] outline-none">
                <option value="">Select Supplier...</option>
                {suppliers.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
              </select>
            </div>
          </div>
          <button type="submit" className="w-full bg-[#1E7B44] text-white py-2 rounded-lg font-bold hover:bg-green-800 transition-colors mt-2">
            {createMutation.isPending || updateMutation.isPending ? <Loader2 className="animate-spin mx-auto" /> : "Save Inventory Item"}
          </button>
        </form>
      </Modal>
    </div>
  );
};

export default ProductManagement;
