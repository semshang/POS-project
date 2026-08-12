import React, { useState } from "react";
import { usePermission } from "../../hooks/usePermission";
import { Plus, Edit, Trash2, Search, Loader2 } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getSuppliers, addSupplier, updateSupplier, deleteSupplier } from "../../https";
import { enqueueSnackbar } from "notistack";
import Modal from "../../components/shared/Modal";

const SupplierManagement = () => {
  const { hasRole, hasPermission } = usePermission();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);

  const { data: suppliersData, isLoading } = useQuery({ queryKey: ["suppliers"], queryFn: getSuppliers });
  const suppliers = suppliersData?.data?.data || [];

  const [formData, setFormData] = useState({ name: "", phone: "", email: "", address: "", outstandingPayments: 0 });

  const createMutation = useMutation({
    mutationFn: addSupplier,
    onSuccess: () => { queryClient.invalidateQueries(["suppliers"]); enqueueSnackbar("Supplier added!", { variant: "success" }); setIsModalOpen(false); }
  });

  const updateMutation = useMutation({
    mutationFn: updateSupplier,
    onSuccess: () => { queryClient.invalidateQueries(["suppliers"]); enqueueSnackbar("Supplier updated!", { variant: "success" }); setIsModalOpen(false); }
  });

  const deleteMutation = useMutation({
    mutationFn: deleteSupplier,
    onSuccess: () => { queryClient.invalidateQueries(["suppliers"]); enqueueSnackbar("Supplier deleted!", { variant: "info" }); }
  });

  const handleOpenModal = (supplier = null) => {
    setEditingSupplier(supplier);
    setFormData(supplier || { name: "", phone: "", email: "", address: "", outstandingPayments: 0 });
    setIsModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingSupplier) updateMutation.mutate({ id: editingSupplier._id, ...formData });
    else createMutation.mutate(formData);
  };

  const filteredSuppliers = suppliers.filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase()) || s.phone.includes(searchQuery));

  return (
    <div className="h-full flex flex-col p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-gray-800">Supplier Management</h2>
        <div className="flex gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
            <input type="text" placeholder="Search suppliers..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#1E7B44]" />
          </div>
          <button onClick={() => handleOpenModal()} className="bg-[#1E7B44] text-white px-4 py-2 rounded-lg text-sm font-bold shadow-sm hover:bg-green-800 flex items-center gap-2">
            <Plus size={16} /> Add Supplier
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
                <th className="py-4 px-6">Name</th>
                <th className="py-4 px-6">Contact Info</th>
                <th className="py-4 px-6">Address</th>
                <th className="py-4 px-6 text-right">Outstanding</th>
                <th className="py-4 px-6 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {filteredSuppliers.map((s) => (
                <tr key={s._id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="py-4 px-6 font-bold text-gray-800">{s.name}</td>
                  <td className="py-4 px-6 text-gray-600">
                    <p>{s.phone}</p>
                    <p className="text-xs text-blue-500">{s.email}</p>
                  </td>
                  <td className="py-4 px-6 text-gray-600 max-w-[200px] truncate" title={s.address}>{s.address || "N/A"}</td>
                  <td className="py-4 px-6 text-right font-bold text-red-500">NPR {s.outstandingPayments}</td>
                  <td className="py-4 px-6">
                    <div className="flex items-center justify-center gap-2">
                      <button onClick={() => handleOpenModal(s)} className="text-blue-500 hover:text-blue-700 p-1"><Edit size={16} /></button>
                      <button onClick={() => { if(window.confirm('Delete this supplier?')) deleteMutation.mutate(s._id); }} className="text-red-500 hover:text-red-700 p-1"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingSupplier ? "Edit Supplier" : "Add Supplier"}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Supplier Name</label>
            <input type="text" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm focus:border-[#1E7B44] outline-none" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Phone Number</label>
              <input type="text" required value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm focus:border-[#1E7B44] outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Email</label>
              <input type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm focus:border-[#1E7B44] outline-none" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Address</label>
            <textarea value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm focus:border-[#1E7B44] outline-none h-20" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Outstanding Payments (NPR)</label>
            <input type="number" value={formData.outstandingPayments} onChange={e => setFormData({...formData, outstandingPayments: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg text-sm focus:border-[#1E7B44] outline-none" />
          </div>
          <button type="submit" className="w-full bg-[#1E7B44] text-white py-2 rounded-lg font-bold hover:bg-green-800 transition-colors">
            {createMutation.isPending || updateMutation.isPending ? <Loader2 className="animate-spin mx-auto" /> : "Save Supplier"}
          </button>
        </form>
      </Modal>
    </div>
  );
};

export default SupplierManagement;
