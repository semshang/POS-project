import React, { useState } from "react";
import { usePermission } from "../../hooks/usePermission";
import { Plus, CheckCircle, Clock, Trash2, Search, Loader2 } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getPurchases, addPurchase, updatePurchase, getInventoryProducts, getSuppliers } from "../../https";
import { enqueueSnackbar } from "notistack";
import Modal from "../../components/shared/Modal";

const PurchaseManagement = () => {
  const { hasRole, hasPermission } = usePermission();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { data: purchasesData, isLoading } = useQuery({ queryKey: ["purchases"], queryFn: getPurchases });
  const { data: productsData } = useQuery({ queryKey: ["inventory"], queryFn: getInventoryProducts });
  const { data: suppliersData } = useQuery({ queryKey: ["suppliers"], queryFn: getSuppliers });

  const purchases = purchasesData?.data?.data || [];
  const products = productsData?.data?.data || [];
  const suppliers = suppliersData?.data?.data || [];

  const [formData, setFormData] = useState({ poNumber: "", supplier: "", status: "Pending", items: [], totalAmount: 0 });

  const createMutation = useMutation({
    mutationFn: addPurchase,
    onSuccess: () => { queryClient.invalidateQueries(["purchases"]); queryClient.invalidateQueries(["inventory"]); enqueueSnackbar("Purchase Order created!", { variant: "success" }); setIsModalOpen(false); }
  });

  const updateMutation = useMutation({
    mutationFn: updatePurchase,
    onSuccess: () => { queryClient.invalidateQueries(["purchases"]); queryClient.invalidateQueries(["inventory"]); enqueueSnackbar("Purchase Order updated!", { variant: "success" }); }
  });

  const handleOpenModal = () => {
    setFormData({ poNumber: `PO-${Date.now().toString().slice(-6)}`, supplier: "", status: "Pending", items: [{ product: "", quantity: 1, unitCost: 0, totalCost: 0 }], totalAmount: 0 });
    setIsModalOpen(true);
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...formData.items];
    newItems[index][field] = value;
    if (field === 'quantity' || field === 'unitCost') {
      newItems[index].totalCost = newItems[index].quantity * newItems[index].unitCost;
    }
    const newTotal = newItems.reduce((acc, curr) => acc + curr.totalCost, 0);
    setFormData({ ...formData, items: newItems, totalAmount: newTotal });
  };

  const addItemRow = () => {
    setFormData({ ...formData, items: [...formData.items, { product: "", quantity: 1, unitCost: 0, totalCost: 0 }] });
  };

  const removeItemRow = (index) => {
    const newItems = formData.items.filter((_, i) => i !== index);
    const newTotal = newItems.reduce((acc, curr) => acc + curr.totalCost, 0);
    setFormData({ ...formData, items: newItems, totalAmount: newTotal });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (formData.items.length === 0 || !formData.supplier) {
      return enqueueSnackbar("Please add a supplier and at least one item.", { variant: "warning" });
    }
    createMutation.mutate(formData);
  };

  const markAsReceived = (po) => {
    if (window.confirm("Mark as Received? This will increase inventory stock levels automatically.")) {
      updateMutation.mutate({ id: po._id, status: "Received" });
    }
  };

  const filtered = purchases.filter(p => p.poNumber.toLowerCase().includes(searchQuery.toLowerCase()) || p.supplier?.name?.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="h-full flex flex-col p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-gray-800">Purchase Orders</h2>
        <div className="flex gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
            <input type="text" placeholder="Search PO or Supplier..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#1E7B44]" />
          </div>
          <button onClick={handleOpenModal} className="bg-[#1E7B44] text-white px-4 py-2 rounded-lg text-sm font-bold shadow-sm hover:bg-green-800 flex items-center gap-2">
            <Plus size={16} /> Create PO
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
                <th className="py-4 px-6">PO Number / Date</th>
                <th className="py-4 px-6">Supplier</th>
                <th className="py-4 px-6">Items</th>
                <th className="py-4 px-6 text-right">Total Amount</th>
                <th className="py-4 px-6">Status</th>
                <th className="py-4 px-6 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {filtered.map((po) => (
                <tr key={po._id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="py-4 px-6">
                    <p className="font-bold text-gray-800">{po.poNumber}</p>
                    <p className="text-xs text-gray-500">{new Date(po.date).toLocaleDateString()}</p>
                  </td>
                  <td className="py-4 px-6 text-gray-700 font-semibold">{po.supplier?.name}</td>
                  <td className="py-4 px-6 text-gray-600">{po.items.length} items</td>
                  <td className="py-4 px-6 text-right font-bold text-gray-900">NPR {po.totalAmount}</td>
                  <td className="py-4 px-6">
                    <span className={`px-2 py-1 rounded text-[11px] font-bold ${
                      po.status === "Received" ? "bg-green-100 text-green-800" :
                      po.status === "Pending" ? "bg-yellow-100 text-yellow-800" :
                      "bg-red-100 text-red-800"
                    }`}>
                      {po.status === "Pending" && <Clock size={10} className="inline mr-1" />}
                      {po.status === "Received" && <CheckCircle size={10} className="inline mr-1" />}
                      {po.status}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-center">
                    {po.status === "Pending" && (
                      <button onClick={() => markAsReceived(po)} className="text-white bg-[#1E7B44] hover:bg-green-700 text-xs font-bold px-3 py-1.5 rounded transition-colors shadow-sm">
                        Receive Stock
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create Purchase Order">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">PO Number</label>
              <input type="text" readOnly value={formData.poNumber} className="w-full px-3 py-2 border bg-gray-50 rounded-lg text-sm outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Supplier</label>
              <select required value={formData.supplier} onChange={e => setFormData({...formData, supplier: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm focus:border-[#1E7B44] outline-none">
                <option value="">Select Supplier...</option>
                {suppliers.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
              </select>
            </div>
          </div>
          
          <div className="border border-gray-200 rounded-lg p-4 bg-gray-50/50">
            <div className="flex justify-between items-center mb-2">
              <h4 className="text-sm font-bold text-gray-700">Order Items</h4>
              {hasPermission('InventoryManagement', 'Create') && (
            <button type="button" onClick={addItemRow} className="text-xs text-blue-600 hover:underline flex items-center gap-1">+ Add Item</button>
          )}
            </div>
            {formData.items.map((item, idx) => (
              <div key={idx} className="flex gap-2 items-end mb-2">
                <div className="flex-1">
                  <select required value={item.product} onChange={e => handleItemChange(idx, 'product', e.target.value)} className="w-full px-2 py-1.5 border rounded text-xs">
                    <option value="">Product...</option>
                    {products.map(p => <option key={p._id} value={p._id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="w-20">
                  <input type="number" required min="1" placeholder="Qty" value={item.quantity} onChange={e => handleItemChange(idx, 'quantity', Number(e.target.value))} className="w-full px-2 py-1.5 border rounded text-xs" />
                </div>
                <div className="w-24">
                  <input type="number" required min="0" placeholder="Unit Cost" value={item.unitCost} onChange={e => handleItemChange(idx, 'unitCost', Number(e.target.value))} className="w-full px-2 py-1.5 border rounded text-xs" />
                </div>
                <div className="w-24 text-right bg-white border px-2 py-1.5 rounded text-xs font-bold text-gray-700">
                  {item.totalCost}
                </div>
                <button type="button" onClick={() => removeItemRow(idx)} className="p-1.5 text-red-500 hover:bg-red-50 rounded"><Trash2 size={14}/></button>
              </div>
            ))}
            <div className="text-right font-black text-gray-900 mt-4 text-lg border-t pt-2">
              Total: NPR {formData.totalAmount}
            </div>
          </div>

          <button type="submit" className="w-full bg-[#1E7B44] text-white py-2 rounded-lg font-bold hover:bg-green-800 transition-colors">
            {createMutation.isPending ? <Loader2 className="animate-spin mx-auto" /> : "Create Order"}
          </button>
        </form>
      </Modal>
    </div>
  );
};

export default PurchaseManagement;
