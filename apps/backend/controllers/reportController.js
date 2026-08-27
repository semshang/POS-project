const createHttpError = require('http-errors');
const Order = require('../models/orderModel');
const MenuItem = require('../models/menuItemModel');
const Category = require('../models/categoryModel');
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
    if (!req.user.outlet) {
        return next(createHttpError(400, "User is not assigned to any outlet."));
      }
      filter.outlet = req.user.outlet;
    
    const { dateFilter = 'today' } = req.query;
    const { start, end } = getDateRange(dateFilter);
    filter.orderDate = { $gte: start, $lte: end };
    const orders = await Order.find(filter);

    const totalOrders = orders.length;
    const completedOrders = orders.filter(o => o.orderStatus === 'Completed').length;
    const cancelledOrders = orders.filter(o => o.orderStatus === 'Cancelled').length;
    
    // Revenue and payment breakdown come from authoritative Payment records
    // — never from client-declared order flags.
    const Payment = require('../models/paymentModel');
    const completedPayments = await Payment.find({
      outlet: filter.outlet,
      status: 'Completed',
      createdAt: { $gte: start, $lte: end },
    });

    let totalRevenue = 0;
    let totalTaxes = 0;
    let totalDiscounts = 0;

    orders.forEach(o => {
      if (o.orderStatus !== 'Cancelled') {
        totalTaxes += (o.bills?.tax || 0);
        totalDiscounts += (o.bills?.discount || 0);
      }
    });

    // Seed the breakdown with every active payment method for this outlet, so a
    // configured method (e.g. Cash) always appears — even with zero sales in the
    // period — instead of vanishing when it has no transactions. Driven by each
    // tenant's own configured methods, so it stays generic across outlets.
    const PaymentMethod = require('../models/paymentMethodModel');
    const activeMethods = await PaymentMethod.find({ outlet: filter.outlet, isActive: true }).select('name');

    const payments = { Total: 0 };
    activeMethods.forEach(m => { if (m.name) payments[m.name] = 0; });
    completedPayments.forEach(p => {
      const amount = (p.amount || 0);
      totalRevenue += amount;
      const methodName = p.method || 'Unknown';
      payments[methodName] = (payments[methodName] || 0) + amount;
      payments.Total += amount;
    });

    const averageOrderValue = completedOrders > 0 ? (totalRevenue / completedOrders).toFixed(2) : 0;

    // Generate chart data (Sales Trend)
    const chartData = {};
    if (dateFilter === 'today' || dateFilter === 'yesterday') {
      for (let i = 0; i < 24; i++) chartData[`${i.toString().padStart(2, '0')}:00`] = 0;
      completedPayments.forEach(p => {
        const hr = new Date(p.createdAt).getHours().toString().padStart(2, '0') + ':00';
        chartData[hr] += (p.amount || 0);
      });
    } else {
      let d = new Date(start);
      while(d <= end) {
        chartData[d.toISOString().split('T')[0]] = 0;
        d.setDate(d.getDate() + 1);
      }
      completedPayments.forEach(p => {
        const dStr = new Date(p.createdAt).toISOString().split('T')[0];
        if(chartData[dStr] !== undefined) chartData[dStr] += (p.amount || 0);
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



const getExportReport = async (req, res, next) => {
  try {
    const { format = 'pdf', type = 'sales', dateFilter = 'today' } = req.query;
    
    // 1. Fetch the data based on type & date
    const filter = {};
    if (!req.user.outlet) {
        return next(createHttpError(400, "User is not assigned to any outlet."));
      }
      filter.outlet = req.user.outlet;
    const { start, end } = getDateRange(dateFilter);
    filter.orderDate = { $gte: start, $lte: end };

    const orders = await Order.find(filter).populate('room');

    if (format === 'csv') {
      let csvString = '';
      if (type === 'sales') {
        const Room = require('../models/roomModel');
        const allRooms = await Room.find({ outlet: filter.outlet });
        const occupiedCount = allRooms.filter(r => r.status === 'Occupied' || r.status === 'Reserved').length;
        const totalRooms = allRooms.length;
        const availableCount = totalRooms - occupiedCount;
        const occupancyRate = totalRooms > 0 ? Math.round((occupiedCount / totalRooms) * 100) : 0;

        // Revenue and payment breakdown come from authoritative Payment
        // records — never from client-declared order flags.
        const Payment = require('../models/paymentModel');
        const completedPayments = await Payment.find({
          outlet: filter.outlet,
          status: 'Completed',
          createdAt: { $gte: start, $lte: end },
        });

        let totalRevenue = 0, completed = 0, pending = 0, cancelled = 0;
        let paymentBreakdown = { Cash: 0, eSewa: 0, Khalti: 0, FonePay: 0, 'Room Bill': 0, Card: 0 };
        let itemMap = {};

        completedPayments.forEach(p => {
            const amount = (p.amount || 0);
            totalRevenue += amount;
            const pMethod = p.method || 'Unknown';
            if (paymentBreakdown[pMethod] === undefined) paymentBreakdown[pMethod] = 0;
            paymentBreakdown[pMethod] += amount;
        });

        orders.forEach(o => {
            if (o.orderStatus === 'Completed' || o.orderStatus === 'Paid') completed++;
            else if (o.orderStatus === 'Cancelled') cancelled++;
            else pending++;

            if (o.items) {
               o.items.forEach(item => {
                   if (!itemMap[item.name]) itemMap[item.name] = 0;
                   itemMap[item.name] += item.quantity;
               });
            }
        });

        const avgOrder = completed > 0 ? (totalRevenue / completed).toFixed(2) : 0;
        const sortedItems = Object.keys(itemMap).map(name => ({ name, qty: itemMap[name] })).sort((a,b) => b.qty - a.qty).slice(0, 10);
        
        const generatedDate = new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).toUpperCase();
        const generatedBy = req.user.name ? `${req.user.name} (${req.user.roleName || 'Owner'})` : (req.user.roleName || 'Owner');

        let csv = [];
        csv.push(`Paradise Inn Resort`);
        csv.push(`Sales Report`);
        csv.push(``);
        csv.push(`Date Range: ${dateFilter}`);
        csv.push(`Generated On: ${generatedDate}`);
        csv.push(`Generated By: ${generatedBy}`);
        csv.push(``);
        
        csv.push(`--------------------------------------------------`);
        csv.push(`BUSINESS SUMMARY`);
        csv.push(`Total Revenue,Orders,Completed,Pending,Cancelled,Avg Order`);
        csv.push(`${totalRevenue},${orders.length},${completed},${pending},${cancelled},${avgOrder}`);
        csv.push(``);
        
        csv.push(`--------------------------------------------------`);
        csv.push(`ROOM OCCUPANCY SUMMARY`);
        csv.push(`Occupied Rooms: ${occupiedCount}`);
        csv.push(`Available Rooms: ${availableCount}`);
        csv.push(`Occupancy Rate: ${occupancyRate}%`);
        csv.push(``);
        
        csv.push(`--------------------------------------------------`);
        csv.push(`PAYMENT BREAKDOWN`);
        Object.keys(paymentBreakdown).forEach(k => {
           if (paymentBreakdown[k] > 0) csv.push(`${k} ............ ${paymentBreakdown[k].toFixed(2)}`);
        });
        csv.push(``);
        
        csv.push(`--------------------------------------------------`);
        csv.push(`TOP SELLING ITEMS`);
        sortedItems.forEach(item => {
            csv.push(`${item.name} ............ ${item.qty}`);
        });
        csv.push(``);
        
        csv.push(`--------------------------------------------------`);
        csv.push(`ORDER DETAILS`);
        csv.push(`S.N.,Order Number,Date,Time,Guest Name,Room Number,Order Type,Payment Method,Payment Status,Order Status,Staff / Receptionist,Items Count,Subtotal,Discount,Tax,Grand Total`);
        
        let grandTotalRev = 0;
        orders.forEach((o, index) => {
            const dateObj = new Date(o.orderDate);
            const dateStr = dateObj.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
            const timeStr = dateObj.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
            const ordNum = `ORD-${(index+1).toString().padStart(4, '0')}`;
            const guest = (o.customerDetails?.name || '').replace(/"/g, '""');
            const room = o.room?.roomNo || 'Takeaway';
            const oType = o.orderType || '';
            const pMethod = (o.payments && o.payments.length > 0) ? o.payments[0].method : (o.paymentMethod || 'Cash');
            
            const sub = o.bills?.total || 0;
            const disc = o.bills?.discount || 0;
            const tax = o.bills?.tax || 0;
            const gt = o.bills?.totalWithTax || 0;
            const itemsCount = o.items ? o.items.reduce((sum, item) => sum + item.quantity, 0) : 0;
            grandTotalRev += gt;
            
            csv.push(`${index+1},${ordNum},${dateStr},${timeStr},"${guest}",${room},${oType},${pMethod},${o.paymentStatus || 'Pending'},${o.orderStatus || 'New'},${o.waiterName || ''},${itemsCount},${sub},${disc},${tax},${gt}`);
        });
        
        csv.push(``);
        csv.push(`--------------------------------------------------`);
        csv.push(`GRAND TOTALS`);
        csv.push(`TOTAL REVENUE`);
        csv.push(`${grandTotalRev.toFixed(2)}`);
        csv.push(`--------------------------------------------------`);
        csv.push(`Report Generated by Paradise Inn POS`);
        
        csvString = csv.join('\n');
      } else {
        csvString = 'No data or unsupported report type for CSV.';
      }

      res.header('Content-Type', 'text/csv');
      res.attachment(`Paradise_Inn_${type}_Report_${dateFilter}.csv`);
      return res.send(csvString);

    } else if (format === 'pdf') {
      const doc = new PDFDocument({ margin: 50, bufferPages: true });
      res.writeHead(200, {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment;filename=Paradise_Inn_${type}_Report_${dateFilter}.pdf`,
      });
      doc.pipe(res);

      // Header Background Box
      doc.rect(50, 40, doc.page.width - 100, 50).fill('#1A4331');

      // Left Text
      doc.fillColor('#FFFFFF');
      doc.font('Helvetica-Bold').fontSize(16).text('PARADISE INN KULEKHANI', 65, 52);
      doc.font('Helvetica').fontSize(9).text('RESORT • POS MANAGEMENT SYSTEM', 65, 72);
      
      // Right Text
      const rightText1 = 'SALES REPORT';
      const rightText2 = `${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase()}`;
      doc.font('Helvetica-Bold').fontSize(14).text(rightText1, doc.page.width - 65 - doc.widthOfString(rightText1), 52);
      doc.font('Helvetica').fontSize(9).text(rightText2, doc.page.width - 65 - doc.widthOfString(rightText2), 72);

      // Reset for body content
      doc.fillColor('#000000');
      doc.x = 50;
      doc.y = 120;

      if (type === 'sales') {
        doc.fontSize(22).font('Helvetica-Bold').fillColor('#1A4331').text('Room Sales & Payment Report', 50, doc.y, { align: 'center' });
        doc.moveDown(0.2);
        
        doc.fontSize(10).font('Helvetica').fillColor('#666666');
        doc.text(`Reporting period: ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} • Room-based orders only`, 50, doc.y);
        doc.moveDown(1.5);

        let totalSales = 0;
        let cashTotal = 0;
        let onlineTotal = 0;

        let cashOrders = [];
        let onlineOrders = [];

        // Money totals come from authoritative Payment records.
        const Payment = require('../models/paymentModel');
        const completedPayments = await Payment.find({
          outlet: filter.outlet,
          status: 'Completed',
          createdAt: { $gte: start, $lte: end },
        });
        completedPayments.forEach(p => {
            const amount = (p.amount || 0);
            totalSales += amount;
            if ((p.method || '').toLowerCase() === 'cash') {
                cashTotal += amount;
            } else {
                onlineTotal += amount;
            }
        });

        // STRICT FILTERING: orderType = Room Service, paymentStatus = Paid
        const validOrders = orders.filter(o => o.orderType === 'Room Service' && o.paymentStatus === 'Paid');

        validOrders.forEach(o => {
            // Determine display method for the table
            let method = o.paymentMethod || 'Cash';
            if (o.payments && o.payments.length > 0) {
                method = o.payments[0].method || method;
            }
            o._computedMethod = method;

            if (method.toLowerCase() === 'cash') {
                cashOrders.push(o);
            } else {
                onlineOrders.push(o);
            }
        });
        
        const totalOrdersCount = validOrders.length;
        
        // --- 4 STAT BOXES (Continuous Row) ---
        const boxWidth = (doc.page.width - 100) / 4;
        const boxHeight = 50;
        const boxY = doc.y;
        
        // Draw the outer continuous background
        doc.rect(50, boxY, doc.page.width - 100, boxHeight).fill('#E8F5E9');
        doc.rect(50, boxY, doc.page.width - 100, boxHeight).stroke('#CCCCCC');
        
        const stats = [
          { title: 'TOTAL SALES', value: `Rs. ${totalSales.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}` },
          { title: 'ROOM ORDERS', value: `${totalOrdersCount}` },
          { title: 'CASH RECEIVED', value: `Rs. ${cashTotal.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}` },
          { title: 'ONLINE RECEIVED', value: `Rs. ${onlineTotal.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}` }
        ];
        
        stats.forEach((stat, i) => {
           const sectionX = 50 + i * boxWidth;
           
           if (i > 0) {
             doc.moveTo(sectionX, boxY).lineTo(sectionX, boxY + boxHeight).stroke('#CCCCCC');
           }
           
           doc.fontSize(8).font('Helvetica-Bold').fillColor('#333333').text(stat.title, sectionX + 10, boxY + 10, { width: boxWidth - 20 });
           doc.fontSize(16).font('Helvetica').fillColor('#333333').text(stat.value, sectionX + 10, boxY + 25, { width: boxWidth - 20 });
        });
        doc.y = boxY + boxHeight + 30;

        const checkPageBreak = (height = 20) => {
          if (doc.y + height > doc.page.height - 70) {
            doc.addPage();
            doc.y = 50;
            return true;
          }
          return false;
        };

        // Table helper with full bordered grid support
        const drawTableRow = (y, cols, isHeader = false, bgColor = null) => {
           const rowHeight = 20;
           const startX = 50;
           const endX = doc.page.width - 50;

           // 1. Row Background
           const fillCol = bgColor ? bgColor : (isHeader ? '#1A4331' : null);
           if (fillCol) {
             doc.rect(startX, y - 5, endX - startX, rowHeight).fill(fillCol);
           }
           
           // 2. Draw Text (shifted +5px for padding)
           doc.font(isHeader ? 'Helvetica-Bold' : 'Helvetica').fontSize(9).fillColor(isHeader ? '#FFFFFF' : '#333333');
           cols.forEach(c => {
             doc.text(c.text, c.x + 5, y, { width: c.w - 10, align: c.align || 'left' });
           });
           
           // 3. Draw Grid Lines (stroke on top to ensure visibility)
           if (isHeader) {
               doc.moveTo(startX, y - 5).lineTo(endX, y - 5).stroke('#1A4331'); // Distinct top border for header
           }
           doc.moveTo(startX, y - 5 + rowHeight).lineTo(endX, y - 5 + rowHeight).stroke('#CCCCCC'); // Bottom border
           doc.moveTo(startX, y - 5).lineTo(startX, y - 5 + rowHeight).stroke('#CCCCCC'); // Left outer border
           doc.moveTo(endX, y - 5).lineTo(endX, y - 5 + rowHeight).stroke('#CCCCCC'); // Right outer border
           
           // Inner vertical column separators
           cols.forEach((c, idx) => {
              if (idx > 0) {
                 doc.moveTo(c.x, y - 5).lineTo(c.x, y - 5 + rowHeight).stroke('#CCCCCC');
              }
           });
        };

        const renderOrdersTable = (title, orderList, isGlobalRoomTable = false) => {
            checkPageBreak(60);
            doc.font('Helvetica-Bold').fontSize(14).fillColor('#1A4331').text(title, 50, doc.y);
            doc.moveDown(0.5);
            
            let startY = doc.y;
            const cols = [];
            // Total table width = doc.page.width - 100 = 512.
            if (isGlobalRoomTable) {
                cols.push({ text: 'Order #', x: 50, w: 60 });
                cols.push({ text: 'Room', x: 110, w: 50 });
                cols.push({ text: 'Guest', x: 160, w: 120 });
                cols.push({ text: 'Items', x: 280, w: 50, align: 'center' });
                cols.push({ text: 'Payment', x: 330, w: 80 });
                cols.push({ text: 'Status', x: 410, w: 72 });
                cols.push({ text: 'Amount (Rs)', x: 482, w: 80, align: 'right' });
            } else {
                cols.push({ text: 'Order #', x: 50, w: 70 });
                cols.push({ text: 'Room', x: 120, w: 60 });
                cols.push({ text: 'Guest', x: 180, w: 140 });
                cols.push({ text: 'Payment', x: 320, w: 90 });
                cols.push({ text: 'Status', x: 410, w: 72 });
                cols.push({ text: 'Amount (Rs)', x: 482, w: 80, align: 'right' });
            }
            
            drawTableRow(startY, cols, true);
            doc.y = startY + 20;
            
            orderList.forEach(o => {
               checkPageBreak(25);
               
               let bgColor = null;
               if (o._computedMethod.toLowerCase() === 'cash') {
                   bgColor = '#F5F5DC'; // Beige for Cash Payments
               } else {
                   bgColor = '#E8F5E9'; // Light Green for Online Payments
               }
               
               const rCols = [];
               if (isGlobalRoomTable) {
                   rCols.push({ text: (o._id || '').toString().slice(-5).toUpperCase(), x: 50, w: 60 });
                   rCols.push({ text: o.room?.roomNo || 'N/A', x: 110, w: 50 });
                   rCols.push({ text: (o.customerDetails?.name || 'N/A').substring(0,18), x: 160, w: 120 });
                   rCols.push({ text: `${o.items?.length || 0}`, x: 280, w: 50, align: 'center' });
                   rCols.push({ text: o._computedMethod, x: 330, w: 80 });
                   rCols.push({ text: o.orderStatus, x: 410, w: 72 });
                   rCols.push({ text: (o.bills?.totalWithTax || 0).toFixed(2), x: 482, w: 80, align: 'right' });
               } else {
                   rCols.push({ text: (o._id || '').toString().slice(-5).toUpperCase(), x: 50, w: 70 });
                   rCols.push({ text: o.room?.roomNo || 'N/A', x: 120, w: 60 });
                   rCols.push({ text: (o.customerDetails?.name || 'N/A').substring(0,22), x: 180, w: 140 });
                   rCols.push({ text: o._computedMethod, x: 320, w: 90 });
                   rCols.push({ text: o.orderStatus, x: 410, w: 72 });
                   rCols.push({ text: (o.bills?.totalWithTax || 0).toFixed(2), x: 482, w: 80, align: 'right' });
               }
               
               drawTableRow(doc.y, rCols, false, bgColor);
               doc.y += 20;
            });
            doc.moveDown(1.5);
        };

        // --- ROOM ORDERS TABLE ---
        if (validOrders.length > 0) {
           renderOrdersTable('All Room Orders', validOrders, true);
        }
        
        // --- CASH PAYMENTS SECTION ---
        if (cashOrders.length > 0) {
           renderOrdersTable('Cash Payments — Payment Received', cashOrders, false);
        } else {
           checkPageBreak(60);
           doc.font('Helvetica-Bold').fontSize(14).fillColor('#1A4331').text('Cash Payments — Payment Received', 50, doc.y);
           doc.moveDown(0.5);
           doc.font('Helvetica').fontSize(10).fillColor('#666666').text('No cash payments recorded for this period.');
           doc.moveDown(2);
        }
        
        // --- ONLINE PAYMENTS SECTION ---
        if (onlineOrders.length > 0) {
           renderOrdersTable('Online Payments — Payment Received', onlineOrders, false);
        } else {
           checkPageBreak(60);
           doc.font('Helvetica-Bold').fontSize(14).fillColor('#1A4331').text('Online Payments — Payment Received', 50, doc.y);
           doc.moveDown(0.5);
           doc.font('Helvetica').fontSize(10).fillColor('#666666').text('No online payments recorded for this period.');
           doc.moveDown(2);
        }

        // --- PAYMENT BREAKDOWN TABLE ---
        checkPageBreak(80);
        doc.font('Helvetica-Bold').fontSize(14).fillColor('#1A4331').text('Payment Breakdown', 50, doc.y);
        doc.moveDown(0.5);
        
        let pBreakdown = {};
        validOrders.forEach(o => {
            let method = o._computedMethod;
            if (!pBreakdown[method]) pBreakdown[method] = { count: 0, amount: 0 };
            pBreakdown[method].count += 1;
            pBreakdown[method].amount += (o.bills?.totalWithTax || 0);
        });
        
        let startY = doc.y;
        const payCols = [
          { text: 'Payment Method', x: 50, w: 250 },
          { text: 'Orders', x: 300, w: 130, align: 'center' },
          { text: 'Amount (Rs)', x: 430, w: 132, align: 'right' }
        ];
        
        drawTableRow(startY, payCols, true);
        doc.y = startY + 20;
        
        Object.keys(pBreakdown).forEach(method => {
            checkPageBreak(25);
            drawTableRow(doc.y, [
              { text: method, x: 50, w: 250 },
              { text: `${pBreakdown[method].count}`, x: 300, w: 130, align: 'center' },
              { text: pBreakdown[method].amount.toFixed(2), x: 430, w: 132, align: 'right' }
            ]);
            doc.y += 20;
        });
        checkPageBreak(25);
        // Draw the TOTAL row as a normal row, but bold it manually, or just use a normal row with black text
        // We shouldn't use isHeader=true because that forces white text in our drawTableRow logic
        doc.rect(50, doc.y - 5, doc.page.width - 100, 20).fill('#F9F9F9');
        doc.moveTo(50, doc.y - 5).lineTo(doc.page.width - 50, doc.y - 5).stroke('#CCCCCC');
        doc.moveTo(50, doc.y - 5 + 20).lineTo(doc.page.width - 50, doc.y - 5 + 20).stroke('#CCCCCC');
        doc.moveTo(50, doc.y - 5).lineTo(50, doc.y - 5 + 20).stroke('#CCCCCC');
        doc.moveTo(doc.page.width - 50, doc.y - 5).lineTo(doc.page.width - 50, doc.y - 5 + 20).stroke('#CCCCCC');
        doc.moveTo(300, doc.y - 5).lineTo(300, doc.y - 5 + 20).stroke('#CCCCCC');
        doc.moveTo(430, doc.y - 5).lineTo(430, doc.y - 5 + 20).stroke('#CCCCCC');
        
        doc.font('Helvetica-Bold').fontSize(9).fillColor('#333333');
        doc.text('TOTAL', 55, doc.y, { width: 240 });
        doc.text(`${totalOrdersCount}`, 305, doc.y, { width: 120, align: 'center' });
        doc.text(totalSales.toFixed(2), 435, doc.y, { width: 122, align: 'right' });
        
        doc.moveDown(1.5);
        doc.y += 10;
        
        // --- TOP SELLING ITEMS TABLE ---
        checkPageBreak(80);
        doc.font('Helvetica-Bold').fontSize(14).fillColor('#1A4331').text('Top Selling Food Items', 50, doc.y);
        doc.moveDown(0.5);
        
        let itemMap = {};
        validOrders.forEach(o => {
            if (o.items) {
               o.items.forEach(item => {
                   if (!itemMap[item.name]) itemMap[item.name] = { qty: 0, revenue: 0, category: 'Uncategorized' };
                   itemMap[item.name].qty += item.quantity;
                   itemMap[item.name].revenue += item.price;
               });
            }
        });

        const itemNames = Object.keys(itemMap);
        const menuItems = await MenuItem.find({ name: { $in: itemNames }, outlet: filter.outlet }).populate('categoryId');
        menuItems.forEach(mi => {
            if (itemMap[mi.name]) {
                itemMap[mi.name].category = mi.categoryId?.name || 'Uncategorized';
            }
        });
        
        const sortedItems = Object.keys(itemMap)
           .map(name => ({ name, ...itemMap[name] }))
           .sort((a, b) => b.qty - a.qty)
           .slice(0, 10);
           
        startY = doc.y;
        // Total width: 512
        const itemCols = [
          { text: 'Item', x: 50, w: 180 },
          { text: 'Category', x: 230, w: 130 },
          { text: 'Quantity', x: 360, w: 80, align: 'center' },
          { text: 'Sales (Rs)', x: 440, w: 122, align: 'right' }
        ];
        drawTableRow(startY, itemCols, true);
        doc.y = startY + 20;
        
        sortedItems.forEach(item => {
            checkPageBreak(25);
            drawTableRow(doc.y, [
              { text: item.name.substring(0, 30), x: 50, w: 180 },
              { text: item.category.substring(0, 25), x: 230, w: 130 },
              { text: `${item.qty}`, x: 360, w: 80, align: 'center' },
              { text: item.revenue.toFixed(2), x: 440, w: 122, align: 'right' }
            ]);
            doc.y += 20;
        });

        // --- COLOR LEGEND ---
        checkPageBreak(40);
        doc.moveDown(1);
        doc.fontSize(9).fillColor('#666666').text('Legend: Cash = Beige • Online = Light Green');
      }

      // Footer
      const pages = doc.bufferedPageRange();
      for (let i = 0; i < pages.count; i++) {
        doc.switchToPage(i);
        let oldBottom = doc.page.margins.bottom;
        doc.page.margins.bottom = 0;
        doc.fontSize(9).fillColor('#999999').text(
          `Paradise Inn Kulekhani • Confidential POS Report Generated by Resort POS`,
          50,
          doc.page.height - 40,
          { align: 'center', width: doc.page.width - 100 }
        );
        doc.page.margins.bottom = oldBottom;
      }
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
  getExportReport
};
