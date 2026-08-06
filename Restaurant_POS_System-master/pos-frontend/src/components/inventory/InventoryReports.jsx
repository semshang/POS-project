import React from "react";
import { Download, FileText, FileSpreadsheet, Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getInventoryProducts, getSuppliers, getPurchases, getStockMovements } from "../../https";
import jsPDF from "jspdf";
import "jspdf-autotable";
import * as XLSX from "xlsx";
import { enqueueSnackbar } from "notistack";

const InventoryReports = () => {
  const { data: pData, isLoading: pLoad } = useQuery({ queryKey: ["inventory"], queryFn: getInventoryProducts });
  const { data: sData, isLoading: sLoad } = useQuery({ queryKey: ["suppliers"], queryFn: getSuppliers });
  const { data: poData, isLoading: poLoad } = useQuery({ queryKey: ["purchases"], queryFn: getPurchases });
  const { data: mData, isLoading: mLoad } = useQuery({ queryKey: ["stockMovements"], queryFn: () => getStockMovements() });

  const isExporting = pLoad || sLoad || poLoad || mLoad;

  const exportPDF = (type) => {
    if (isExporting) return;
    try {
      const doc = new jsPDF();
      doc.text(`Paradise Inn - ${type} Report`, 14, 15);
      
      let head = [];
      let body = [];

      if (type === 'Inventory') {
        head = [["Product", "Category", "Stock", "Cost", "Price", "Status"]];
        body = (pData?.data?.data || []).map(p => [p.name, p.category?.name || "-", `${p.quantity} ${p.unit}`, p.purchaseCost, p.price, p.status]);
      } else if (type === 'Suppliers') {
        head = [["Name", "Phone", "Email", "Outstanding"]];
        body = (sData?.data?.data || []).map(s => [s.name, s.phone, s.email, s.outstandingPayments]);
      } else if (type === 'Purchases') {
        head = [["PO Number", "Date", "Supplier", "Status", "Amount"]];
        body = (poData?.data?.data || []).map(p => [p.poNumber, new Date(p.date).toLocaleDateString(), p.supplier?.name, p.status, p.totalAmount]);
      } else if (type === 'Stock Usage') {
        head = [["Date", "Product", "Type", "Quantity", "Notes"]];
        body = (mData?.data?.data || []).map(m => [new Date(m.date).toLocaleDateString(), m.product?.name, m.type, m.quantity, m.notes]);
      }

      doc.autoTable({ head, body, startY: 20, theme: 'grid', headStyles: { fillColor: [30, 123, 68] } });
      doc.save(`${type.toLowerCase().replace(' ', '_')}_report.pdf`);
      enqueueSnackbar(`${type} PDF exported!`, { variant: "success" });
    } catch (e) {
      console.error(e);
      enqueueSnackbar("Export failed", { variant: "error" });
    }
  };

  const exportExcel = (type) => {
    if (isExporting) return;
    try {
      let data = [];
      if (type === 'Inventory') {
        data = (pData?.data?.data || []).map(p => ({ Product: p.name, Category: p.category?.name, Stock: p.quantity, Cost: p.purchaseCost, Price: p.price, Status: p.status }));
      } else if (type === 'Suppliers') {
        data = (sData?.data?.data || []).map(s => ({ Name: s.name, Phone: s.phone, Email: s.email, Outstanding: s.outstandingPayments }));
      } else if (type === 'Purchases') {
        data = (poData?.data?.data || []).map(p => ({ PO: p.poNumber, Date: new Date(p.date).toLocaleDateString(), Supplier: p.supplier?.name, Status: p.status, Amount: p.totalAmount }));
      } else if (type === 'Stock Usage') {
        data = (mData?.data?.data || []).map(m => ({ Date: new Date(m.date).toLocaleDateString(), Product: m.product?.name, Type: m.type, Quantity: m.quantity, Notes: m.notes }));
      }

      const ws = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, type);
      XLSX.writeFile(wb, `${type.toLowerCase().replace(' ', '_')}_report.xlsx`);
      enqueueSnackbar(`${type} Excel exported!`, { variant: "success" });
    } catch (e) {
      console.error(e);
      enqueueSnackbar("Export failed", { variant: "error" });
    }
  };

  const reports = [
    { title: "Inventory Status Report", type: "Inventory", desc: "Complete snapshot of current stock, costs, and availability." },
    { title: "Supplier Directory & Balances", type: "Suppliers", desc: "List of all suppliers and their outstanding payment balances." },
    { title: "Purchase Orders History", type: "Purchases", desc: "Detailed log of all POs, their status, and totals." },
    { title: "Stock Movement & Usage", type: "Stock Usage", desc: "Traceability of all stock ins, outs, damages, and expiration." },
  ];

  return (
    <div className="h-full flex flex-col p-6">
      <h2 className="text-xl font-bold text-gray-800 mb-6">Inventory Reports Engine</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {reports.map((r, idx) => (
          <div key={idx} className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
            <div>
              <h3 className="text-lg font-bold text-gray-800 mb-2">{r.title}</h3>
              <p className="text-sm text-gray-500 mb-6">{r.desc}</p>
            </div>
            <div className="flex gap-3 mt-auto border-t pt-4">
              <button disabled={isExporting} onClick={() => exportPDF(r.type)} className="flex-1 flex items-center justify-center gap-2 bg-red-50 text-red-600 hover:bg-red-100 py-2 rounded-lg text-sm font-bold transition-colors disabled:opacity-50">
                {isExporting ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />} PDF
              </button>
              <button disabled={isExporting} onClick={() => exportExcel(r.type)} className="flex-1 flex items-center justify-center gap-2 bg-green-50 text-green-600 hover:bg-green-100 py-2 rounded-lg text-sm font-bold transition-colors disabled:opacity-50">
                {isExporting ? <Loader2 size={16} className="animate-spin" /> : <FileSpreadsheet size={16} />} Excel (CSV)
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default InventoryReports;
