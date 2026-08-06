const createHttpError = require('http-errors');
const Order = require('../models/orderModel');
const MenuItem = require('../models/menuItemModel');
const InventoryProduct = require('../models/inventoryProductModel');
const ActivityLog = require('../models/activityLogModel');
const mongoose = require('mongoose');
const PDFDocument = require('pdfkit');
const { Parser } = require('@json2csv/plainjs');

// Helper to determine date ranges
const getDateRange = (filterStr) => {
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  let start = new Date();
  start.setHours(0, 0, 0, 0);

  switch (filterStr) {
    case 'yesterday':
      start.setDate(start.getDate() - 1);
      end.setDate(end.getDate() - 1);
      end.setHours(23, 59, 59, 999);
      break;
    case 'last7':
      start.setDate(start.getDate() - 6);
      break;
    case 'last30':
      start.setDate(start.getDate() - 29);
      break;
    case 'thisMonth':
      start.setDate(1);
      break;
    case 'lastMonth':
      start.setMonth(start.getMonth() - 1);
      start.setDate(1);
      end.setDate(0); // Last day of previous month
      end.setHours(23, 59, 59, 999);
      break;
    case 'thisYear':
      start.setMonth(0, 1);
      break;
    // Default to today
  }
  return { start, end };
};

const getDashboardReports = async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role !== 'Owner' && req.user.role !== 'Admin' && req.user.outlet) {
      filter.outlet = req.user.outlet;
    }
    
    const { dateFilter = 'today' } = req.query;
    const { start, end } = getDateRange(dateFilter);
    filter.orderDate = { $gte: start, $lte: end };
    const orders = await Order.find(filter);

    const totalOrders = orders.length;
    const completedOrders = orders.filter(o => o.orderStatus === 'Completed').length;
    const cancelledOrders = orders.filter(o => o.orderStatus === 'Cancelled').length;
    
    let totalRevenue = 0;
    let totalTaxes = 0;
    let totalDiscounts = 0;
    
    orders.forEach(o => {
      if (o.orderStatus !== 'Cancelled') {
        totalRevenue += (o.bills?.totalWithTax || 0);
        totalTaxes += (o.bills?.taxAmount || 0);
        totalDiscounts += (o.bills?.discountAmount || 0);
      }
    });

    const averageOrderValue = completedOrders > 0 ? (totalRevenue / completedOrders).toFixed(2) : 0;

    // Payment Breakdown
    const payments = { Cash: 0, Card: 0, QR: 0, Total: 0 };
    orders.forEach(o => {
      if (o.orderStatus === 'Completed' && o.bills?.payments) {
        o.bills.payments.forEach(p => {
          if (p.method === 'Cash') payments.Cash += p.amount;
          else if (p.method === 'Card') payments.Card += p.amount;
          else payments.QR += p.amount;
          payments.Total += p.amount;
        });
      }
    });

    // Generate chart data (Sales Trend)
    const chartData = {};
    if (dateFilter === 'today' || dateFilter === 'yesterday') {
      for (let i = 0; i < 24; i++) chartData[`${i.toString().padStart(2, '0')}:00`] = 0;
      orders.forEach(o => {
        if (o.orderStatus !== 'Cancelled') {
          const hr = new Date(o.orderDate).getHours().toString().padStart(2, '0') + ':00';
          chartData[hr] += (o.bills?.totalWithTax || 0);
        }
      });
    } else {
      let d = new Date(start);
      while(d <= end) {
        chartData[d.toISOString().split('T')[0]] = 0;
        d.setDate(d.getDate() + 1);
      }
      orders.forEach(o => {
        if (o.orderStatus !== 'Cancelled') {
          const dStr = new Date(o.orderDate).toISOString().split('T')[0];
          if(chartData[dStr] !== undefined) chartData[dStr] += (o.bills?.totalWithTax || 0);
        }
      });
    }

    const salesTrend = Object.keys(chartData).map(k => ({ label: k, value: chartData[k] }));

    res.status(200).json({
      success: true,
      data: {
        summary: {
          totalRevenue,
          totalTaxes,
          totalDiscounts,
          totalOrders,
          completedOrders,
          cancelledOrders,
          averageOrderValue,
        },
        payments,
        salesTrend
      }
    });

  } catch (error) {
    next(error);
  }
};

const getSalesReport = async (req, res, next) => {
  // Can expand to more detailed sales breakdown if needed
  next();
};

const getExportReport = async (req, res, next) => {
  try {
    const { format = 'pdf', type = 'sales', dateFilter = 'today' } = req.query;
    
    // 1. Fetch the data based on type & date
    const filter = {};
    if (req.user.role !== 'Owner' && req.user.role !== 'Admin' && req.user.outlet) {
      filter.outlet = req.user.outlet;
    }
    const { start, end } = getDateRange(dateFilter);
    filter.orderDate = { $gte: start, $lte: end };

    const orders = await Order.find(filter).populate('room');

    if (format === 'csv') {
      let dataToExport = [];
      
      if (type === 'sales') {
        dataToExport = orders.map(o => ({
          OrderID: o.orderId || o._id,
          Date: new Date(o.orderDate).toLocaleDateString(),
          Time: new Date(o.orderDate).toLocaleTimeString(),
          Room: o.room?.roomNo || 'Takeaway',
          Status: o.orderStatus,
          Subtotal: o.bills?.subTotal || 0,
          Discount: o.bills?.discountAmount || 0,
          Tax: o.bills?.taxAmount || 0,
          Total: o.bills?.totalWithTax || 0,
        }));
      }

      if (dataToExport.length === 0) dataToExport.push({ Note: 'No data available for this period' });

      const parser = new Parser();
      const csv = parser.parse(dataToExport);

      res.header('Content-Type', 'text/csv');
      res.attachment(`Paradise_Inn_${type}_Report_${dateFilter}.csv`);
      return res.send(csv);

    } else if (format === 'pdf') {
      const doc = new PDFDocument({ margin: 50 });
      res.writeHead(200, {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment;filename=Paradise_Inn_${type}_Report_${dateFilter}.pdf`,
      });
      doc.pipe(res);

      // Header
      doc.fontSize(20).text('Paradise Inn Resort', { align: 'center' });
      doc.fontSize(12).text(`${type.charAt(0).toUpperCase() + type.slice(1)} Report`, { align: 'center' });
      doc.text(`Period: ${start.toLocaleDateString()} to ${end.toLocaleDateString()}`, { align: 'center' });
      doc.moveDown(2);

      if (type === 'sales') {
        let totalRev = 0;
        let totalTax = 0;
        let count = 0;

        orders.forEach(o => {
          if (o.orderStatus === 'Completed') {
            totalRev += (o.bills?.totalWithTax || 0);
            totalTax += (o.bills?.taxAmount || 0);
            count++;
          }
        });

        doc.fontSize(14).text('Summary', { underline: true });
        doc.moveDown();
        doc.fontSize(10).text(`Total Completed Orders: ${count}`);
        doc.text(`Total Tax: NPR ${totalTax.toFixed(2)}`);
        doc.text(`Total Revenue: NPR ${totalRev.toFixed(2)}`);
        doc.moveDown(2);

        doc.fontSize(14).text('Recent Transactions', { underline: true });
        doc.moveDown();
        
        const recentOrders = orders.slice(-50).reverse(); // Last 50 for the PDF to avoid huge files
        recentOrders.forEach(o => {
           doc.fontSize(9).text(`${new Date(o.orderDate).toLocaleString()} | Room: ${o.room?.roomNo || 'N/A'} | Status: ${o.orderStatus} | Total: NPR ${o.bills?.totalWithTax || 0}`);
           doc.moveDown(0.5);
        });
      }

      // Footer
      doc.fontSize(10).text(`Generated by: ${req.user.name} on ${new Date().toLocaleString()}`, 50, doc.page.height - 50, { lineBreak: false });

      doc.end();
    } else {
      throw createHttpError(400, 'Unsupported format');
    }

  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardReports,
  getSalesReport,
  getExportReport
};
