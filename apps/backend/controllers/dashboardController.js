const createHttpError = require("http-errors");
const Order = require("../models/orderModel");
const MenuItem = require("../models/menuItemModel");
const Category = require("../models/categoryModel");
const Room = require("../models/roomModel");
const Reservation = require("../models/reservationModel");
const InventoryProduct = require("../models/inventoryProductModel");


const getDashboardSummary = async (req, res, next) => {
  try {
    const filter = {};
    if (!req.user.outlet) {
        return next(createHttpError(400, "User is not assigned to any outlet."));
      }
      filter.outlet = req.user.outlet;

    const { period = 'today' } = req.query;

    // Determine date ranges for the chart period
    let startDate = new Date();
    startDate.setHours(0, 0, 0, 0); // Default to today
    let endDate = new Date();
    endDate.setHours(23, 59, 59, 999);

    if (period === '7d') {
      startDate.setDate(startDate.getDate() - 6);
    } else if (period === '30d') {
      startDate.setDate(startDate.getDate() - 29);
    } else if (period === 'month') {
      startDate.setDate(1); // Start of current month
    }

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    // Parallel Database Queries
    const [
      ordersToday,

      totalProducts,
      totalCategories,
      ordersPeriod,
      recentOrders,
      popularItemsAgg,
      allRooms,
      allReservations
    ] = await Promise.all([
      // 1. Orders Today
      Order.find({ ...filter, orderDate: { $gte: startOfToday, $lte: endDate } }),

      // 3. Total Products
      MenuItem.countDocuments(filter),
      // 4. Total Categories
      Category.countDocuments(filter),
      // 5. Orders for Chart Period
      Order.find({ ...filter, orderDate: { $gte: startDate, $lte: endDate } }),
      // 6. Recent Orders (limit 5)
      Order.find(filter).populate("room").sort({ createdAt: -1 }).limit(5),
      // 7. Popular Items
      Order.aggregate([
        { $match: filter },
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.itemId",
            name: { $first: "$items.name" },
            quantitySold: { $sum: "$items.quantity" },
            revenue: { $sum: "$items.price" }
          }
        },
        { $sort: { quantitySold: -1 } },
        { $limit: 5 }
      ]),
      // 8. Rooms Data
      Room.find(filter),
      // 9. Reservations Data
      Reservation.find(filter)
    ]);

    // Calculate KPIs for today

    const todaysRevenue = ordersToday.reduce((sum, order) => {
      if (order.orderStatus === 'Completed' || order.paymentStatus === 'Paid') {
        return sum + (order.bills?.totalWithTax || 0);
      }
      return sum;
    }, 0);
    
    // Global active orders instead of just today's count
    const todaysOrdersCount = await Order.countDocuments({
      ...filter,
      orderStatus: { $in: ['New', 'Preparing', 'Ready', 'In Progress'] }
    });
    
    const todaysCustomers = ordersToday.reduce((sum, order) => sum + (order.customerDetails?.guests || 0), 0);
    const pendingKitchenOrders = ordersToday.filter(o => o.orderStatus === "In Progress" || o.orderStatus === "Pending").length;

    // Hotel KPIs
    const availableRooms = allRooms ? allRooms.filter(r => r.status === "Available").length : 0;
    const occupiedRooms = allRooms ? allRooms.filter(r => r.status === "Occupied").length : 0;
    

    const totalRooms = allRooms ? allRooms.length : 0;
    const totalOccupied = occupiedRooms;
    const totalCapacity = totalRooms;
    const occupancyRate = totalCapacity > 0 ? Math.round((totalOccupied / totalCapacity) * 100) : 0;
    
    const todayStr = startOfToday.toISOString().split('T')[0];
    const todaysCheckIns = allReservations ? allReservations.filter(r => r.status !== 'Cancelled' && new Date(r.checkInDate).toISOString().split('T')[0] === todayStr).length : 0;
    const todaysCheckOuts = allReservations ? allReservations.filter(r => r.status !== 'Cancelled' && new Date(r.checkOutDate).toISOString().split('T')[0] === todayStr).length : 0;
    
    // Add room revenue to today's revenue if needed, but POS revenue is handled. We'll just pass hotelStats separately.
    const hotelRevenue = allReservations ? allReservations
      .filter(r => new Date(r.createdAt) >= startOfToday && r.financials?.outstanding === 0)
      .reduce((sum, r) => sum + (r.financials?.totalRoomAmount || 0), 0) : 0;

    const lowStockProducts = await InventoryProduct.find({
      ...filter,
      $expr: { $lte: ["$quantity", "$minStockLevel"] }
    }).limit(10);

    // Format Chart Data
    const chartDataMap = {};
    
    if (period === 'today') {
      for (let i = 0; i < 24; i++) {
        chartDataMap[`${i.toString().padStart(2, '0')}:00`] = 0;
      }
      ordersPeriod.forEach(order => {
        const hour = new Date(order.orderDate).getHours().toString().padStart(2, '0') + ':00';
        chartDataMap[hour] += (order.bills?.totalWithTax || 0);
      });
    } else {
      let d = new Date(startDate);
      while (d <= endDate) {
        const dateStr = d.toISOString().split('T')[0];
        chartDataMap[dateStr] = 0;
        d.setDate(d.getDate() + 1);
      }
      ordersPeriod.forEach(order => {
        const dateStr = new Date(order.orderDate).toISOString().split('T')[0];
        if (chartDataMap[dateStr] !== undefined) {
          chartDataMap[dateStr] += (order.bills?.totalWithTax || 0);
        }
      });
    }

    const salesChart = Object.keys(chartDataMap).map(key => ({
      label: key,
      revenue: chartDataMap[key]
    }));

    // Generate Dynamic Notifications
    const notifications = [];
    
    if (recentOrders.length > 0) {
      notifications.push({
        id: "notif_1",
        title: "New order received",
        message: `Room ${recentOrders[0].room?.roomNo || 'Takeaway'} placed an order of NPR ${recentOrders[0].bills?.totalWithTax || 0}`,
        type: "order",
        time: recentOrders[0].createdAt
      });
    }
    
    if (pendingKitchenOrders > 5) {
      notifications.push({
        id: "notif_2",
        title: "Kitchen Busy",
        message: `There are ${pendingKitchenOrders} pending orders in the kitchen.`,
        type: "alert",
        time: new Date()
      });
    }

    res.status(200).json({
      success: true,
      data: {
        kpis: {
          todaysRevenue: todaysRevenue + hotelRevenue,
          todaysOrders: todaysOrdersCount,
          todaysCustomers,

          pendingKitchenOrders,
          totalProducts,
          totalCategories,
          lowStockCount: lowStockProducts.length 
        },
        hotelStats: {
          availableRooms,
          occupiedRooms,
          occupancyRate,
          todaysCheckIns,
          todaysCheckOuts,
          totalReservations: allReservations.length,
          hotelRevenue
        },
        charts: {
          sales: salesChart
        },
        widgets: {
          recentOrders,
          popularItems: popularItemsAgg,
          lowStockProducts, 
          topSellingCategories: [],

        },
        notifications
      }
    });

  } catch (error) {
    console.error("Dashboard error:", error);
    next(error);
  }
};

module.exports = { getDashboardSummary };
