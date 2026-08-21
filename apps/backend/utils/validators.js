const { z } = require("zod");

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const objectIdSchema = z.string().regex(objectIdRegex, { message: "Invalid ObjectId format" });

const registerSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters long" }),
  email: z.string().email({ message: "Invalid email format" }),
  phone: z.string().regex(/^\d{10}$/, { message: "Phone number must be a 10-digit number" }),
  password: z.string().min(6, { message: "Password must be at least 6 characters long" }),
  username: z.string().min(3, { message: "Username must be at least 3 characters long" }),
  profilePicture: z.string().optional(),
  gender: z.enum(["Male", "Female", "Other"]).optional(),
  dateOfBirth: z.string().optional().nullable(),
  address: z.string().optional(),
  emergencyContact: z.string().optional(),
  department: z.enum(["Reception", "Kitchen", "Waiters", "House Keeping", "Cashier", "Manager", "Security", "Drivers", "Maintenance", "Garden Staff", "Others"]).optional(),
  role: z.union([z.string(), objectIdSchema]),
  monthlySalary: z.number().nonnegative().optional(),
  joiningDate: z.string().optional().nullable(),
  workingHours: z.number().positive().optional(),
  shiftTimings: z.string().optional(),
  outlet: objectIdSchema.optional().nullable()
});

const loginSchema = z.object({
  email: z.string().email({ message: "Invalid email format" }),
  password: z.string().min(1, { message: "Password is required" })
});

const outletSchema = z.object({
  name: z.string().min(2, { message: "Outlet name must be at least 2 characters long" }),
  type: z.enum(["restaurant", "bar", "cafe", "banquet", "room-service"]),
  location: z.string().optional(),
  operatingHours: z.object({
    open: z.string().regex(/^\d{2}:\d{2}$/, { message: "Open time must be HH:MM format" }),
    close: z.string().regex(/^\d{2}:\d{2}$/, { message: "Close time must be HH:MM format" })
  }).optional(),
  taxProfile: z.object({
    vat: z.number().nonnegative(),
    serviceCharge: z.number().nonnegative()
  }).optional(),
  printerConfig: z.object({
    ip: z.string().optional(),
    port: z.number().int().positive().optional()
  }).optional()
});

const orderSchema = z.object({
  customerDetails: z.object({
    name: z.string().min(2, { message: "Customer name must be at least 2 characters long" }),
    phone: z.string().min(5, { message: "Customer phone is required" }),
    guests: z.number().int().positive({ message: "Guest count must be at least 1" })
  }),
  orderType: z.string().optional(),
  orderStatus: z.string().min(1, { message: "Order status is required" }),
  bills: z.object({
    total: z.number().nonnegative(),
    tax: z.number().nonnegative(),
    totalWithTax: z.number().nonnegative(),
    discount: z.number().nonnegative().optional()
  }),
  items: z.array(z.object({
    itemId: z.string().min(1, { message: "Item ID is required" }),
    name: z.string().min(1, { message: "Item name is required" }),
    pricePerQuantity: z.number().positive(),
    quantity: z.number().int().positive(),
    price: z.number().positive(),
    specialRequest: z.string().optional(),
    isCustom: z.boolean().optional()
  })).min(1, { message: "Order must contain at least one item" }),
  room: objectIdSchema.optional(),
  roomNumber: z.string().optional(),
  roomNo: z.string().optional(),
  outlet: objectIdSchema.optional(), // Can be derived from user/request
  paymentMethod: z.string().optional(),
  paymentData: z.object({
    razorpay_order_id: z.string().optional(),
    razorpay_payment_id: z.string().optional()
  }).optional(),
  priority: z.boolean().optional(),
  isDelayed: z.boolean().optional(),
  orderDate: z.string().optional(),
  notes: z.string().optional(),
  clientRequestId: z.string().trim().min(1).max(64).optional()
});

// updateOrderSchema deliberately accepts `payments` (the settlement REQUEST —
// method only; amount is accepted but ignored, the server always computes it)
// and `paymentStatus` (accepted so legacy clients don't 400, but always
// stripped and ignored server-side: only a successful Payment record may set
// an order Paid). `appendItems` is used by the mobile app when adding items
// to a running order.
const updateOrderSchema = orderSchema.partial().extend({
  payments: z.array(z.object({
    method: z.string().min(1, { message: "Payment method is required" }),
    amount: z.number().nonnegative().optional()
  })).optional(),
  paymentStatus: z.string().optional(),
  appendItems: z.boolean().optional()
}).strict();

// Cash settlement request: the order id (and optional idempotency key) only.
// The amount is never accepted from the client.
const cashPaymentSchema = z.object({
  orderId: objectIdSchema,
  clientRequestId: z.string().trim().min(1).max(64).optional()
}).strict();

const categorySchema = z.object({
  name: z.string().min(2, { message: "Category name must be at least 2 characters long" }),
  icon: z.string().optional(),
  bgColor: z.string().optional(),
  outlet: objectIdSchema.optional()
});

const menuItemSchema = z.object({
  name: z.string().min(2, { message: "Menu item name must be at least 2 characters long" }),
  description: z.string().optional(),
  price: z.coerce.number().positive({ message: "Price must be a positive number" }),
  image: z.string().optional(),
  dietaryTags: z.enum(["Vegetarian", "Non-Vegetarian", "Vegan", "None"]).optional(),
  isAvailable: z.boolean().optional(),
  prepStation: z.enum(["Kitchen", "Bar", "Dessert", "None"]).optional(),
  discount: z.coerce.number().min(0).optional(),
  preparationTime: z.coerce.number().min(0).optional(),
  isTodaysSpecial: z.boolean().optional(),
  categoryId: objectIdSchema,
  outlet: objectIdSchema.optional()
});

const createPaymentOrderSchema = z.object({
  amount: z.number().positive({ message: "Amount must be a positive number" })
});

const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().min(1, { message: "Razorpay order ID is required" }),
  razorpay_payment_id: z.string().min(1, { message: "Razorpay payment ID is required" }),
  razorpay_signature: z.string().min(1, { message: "Razorpay signature is required" })
});

const updateStaffSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters long" }).optional(),
  email: z.string().email({ message: "Invalid email format" }).optional(),
  phone: z.string().regex(/^\d{10}$/, { message: "Phone number must be a 10-digit number" }).optional(),
  username: z.string().min(3, { message: "Username must be at least 3 characters long" }).optional(),
  profilePicture: z.string().optional(),
  gender: z.enum(["Male", "Female", "Other"]).optional(),
  dateOfBirth: z.string().optional().nullable(),
  address: z.string().optional(),
  emergencyContact: z.string().optional(),
  department: z.enum(["Reception", "Kitchen", "Waiters", "House Keeping", "Cashier", "Manager", "Security", "Drivers", "Maintenance", "Garden Staff", "Others"]).optional(),
  role: z.union([z.string(), objectIdSchema]).optional(),
  monthlySalary: z.number().nonnegative().optional(),
  joiningDate: z.string().optional().nullable(),
  workingHours: z.number().positive().optional(),
  shiftTimings: z.string().optional(),
  outlet: objectIdSchema.optional().nullable(),
  isEnabled: z.boolean().optional()
}).strict();

const resetPasswordSchema = z.object({
  newPassword: z.string().min(6, { message: "Password must be at least 6 characters long" })
});

const roleSchemaZod = z.object({
  name: z.string().min(2, { message: "Role name must be at least 2 characters long" }),
  description: z.string().optional(),
  permissions: z.record(z.array(z.string())).optional(),
  isSystem: z.boolean().optional(),
  outlet: objectIdSchema.optional().nullable()
}).strict();

const addProductSchema = z.object({
  name: z.string().min(1, "Name is required"),
  sku: z.string().optional(),
  barcode: z.string().optional(),
  description: z.string().optional(),
  category: objectIdSchema,
  unit: z.string().min(1, "Unit is required"),
  quantity: z.coerce.number().min(0).optional(),
  minStockLevel: z.coerce.number().min(0).optional(),
  price: z.coerce.number().min(0).optional(),
  purchaseCost: z.coerce.number().min(0).optional(),
  supplier: objectIdSchema.optional().nullable(),
  expiryDate: z.string().optional().nullable(),
  status: z.enum(["In Stock", "Low Stock", "Out of Stock"]).optional(),
  isArchived: z.boolean().optional(),
  outlet: objectIdSchema.optional().nullable()
});

const updateProductSchema = addProductSchema.partial().strict();

const adjustStockSchema = z.object({
  quantity: z.coerce.number().positive("Quantity must be greater than 0"),
  notes: z.string().optional()
});

const addPurchaseSchema = z.object({
  poNumber: z.string().min(1, "PO Number is required"),
  supplier: objectIdSchema,
  date: z.string().optional().nullable(),
  totalAmount: z.coerce.number().min(0, "Total amount is required"),
  status: z.enum(["Pending", "Received", "Cancelled"]).optional(),
  items: z.array(z.object({
    product: objectIdSchema,
    quantity: z.coerce.number().positive(),
    unitCost: z.coerce.number().nonnegative(),
    totalCost: z.coerce.number().nonnegative()
  })).min(1, "At least one item is required"),
  outlet: objectIdSchema.optional().nullable()
});

const updatePurchaseSchema = addPurchaseSchema.partial().strict();

const addStockMovementSchema = z.object({
  product: objectIdSchema,
  type: z.enum(["IN", "OUT", "DAMAGE", "EXPIRED", "USAGE"]),
  quantity: z.coerce.number().positive("Quantity must be positive"),
  date: z.string().optional().nullable(),
  notes: z.string().optional(),
  referenceId: z.string().optional(),
  outlet: objectIdSchema.optional().nullable()
});

const updateCategorySchema = categorySchema.partial().strict();
const updateMenuItemSchema = menuItemSchema.partial().strict();

const addRoomSchema = z.object({
  roomNo: z.string().min(1, "Room number is required"),
  roomName: z.string().optional(),
  type: z.string().min(1, "Room type is required"),
  roomServices: z.array(z.string()).optional(),
  bed: z.string().min(1, "Bed type is required"),
  capacity: z.coerce.number().positive("Capacity must be positive"),
  pricePerNight: z.coerce.number().nonnegative("Price per night must be non-negative"),
  status: z.enum(["Available", "Occupied", "Reserved", "Cleaning Required", "Under Maintenance", "Payment Pending", "Check Out Completed"]).optional(),
  description: z.string().optional(),
  isActive: z.boolean().optional(),
  outlet: objectIdSchema.optional().nullable()
});

const updateRoomSchema = addRoomSchema.partial().strict();

const guestDetailsSchema = z.object({
  name: z.string().min(1, "Guest name is required"),
  phone: z.string().min(1, "Guest phone is required"),
  email: z.string().email().optional().or(z.literal('')),
  idType: z.string().optional(),
  idNumber: z.string().optional(),
  citizenshipNumber: z.string().optional(),
  passportNumber: z.string().optional()
});

const addReservationSchema = z.object({
  guestDetails: guestDetailsSchema,
  room: objectIdSchema,
  checkInDate: z.string().min(1, "Check-in date is required"),
  checkOutDate: z.string().min(1, "Check-out date is required"),
  status: z.enum(["Pending", "Confirmed", "Checked-in", "Checked-out", "Cancelled"]).optional(),
  financials: z.object({
    totalRoomAmount: z.coerce.number().nonnegative().optional(),
    restaurantCharges: z.coerce.number().nonnegative().optional(),
    deposit: z.coerce.number().nonnegative().optional(),
    outstanding: z.coerce.number().nonnegative().optional()
  }).optional(),
  payments: z.array(z.object({
    method: z.string(),
    amount: z.coerce.number()
  })).optional(),
  specialRequests: z.string().optional(),
  outlet: objectIdSchema.optional().nullable(),
  clientRequestId: z.string().trim().min(1).max(64).optional(),
  roomStatusAfterCheckout: z.string().optional()
});

const updateReservationSchema = addReservationSchema.partial().strict();

const addSupplierSchema = z.object({
  name: z.string().min(1, "Supplier name is required"),
  phone: z.string().min(1, "Supplier phone is required"),
  email: z.string().email().optional().or(z.literal('')),
  address: z.string().optional(),
  outstandingPayments: z.coerce.number().optional(),
  outlet: objectIdSchema.optional().nullable()
});

const updateSupplierSchema = addSupplierSchema.partial().strict();

const addCustomerSchema = z.object({
  name: z.string().min(1, { message: "Name is required" }),
  phone: z.string().min(1, { message: "Phone is required" }),
  email: z.string().email().optional().or(z.literal("")),
  outlet: objectIdSchema.optional()
});

const updateCustomerSchema = addCustomerSchema.partial().strict();


const addPaymentMethodSchema = z.object({
  name: z.string().min(1, "Payment method name is required"),
  qrImage: z.string().optional(),
  description: z.string().optional(),
  isActive: z.boolean().optional(),
  isCash: z.boolean().optional(),
  outlet: objectIdSchema.optional().nullable()
});

const updatePaymentMethodSchema = addPaymentMethodSchema.partial().strict();

module.exports = {
  registerSchema,
  loginSchema,
  outletSchema,
  orderSchema,
  updateOrderSchema,
  cashPaymentSchema,
  categorySchema,
  updateCategorySchema,
  menuItemSchema,
  updateMenuItemSchema,
  objectIdSchema,
  createPaymentOrderSchema,
  verifyPaymentSchema,
  updateStaffSchema,
  resetPasswordSchema,
  roleSchemaZod,
  addProductSchema,
  updateProductSchema,
  adjustStockSchema,
  addPurchaseSchema,
  updatePurchaseSchema,
  addStockMovementSchema,
  addRoomSchema,
  updateRoomSchema,
  addReservationSchema,
  updateReservationSchema,
  addSupplierSchema,
  updateSupplierSchema,
  addCustomerSchema,
  updateCustomerSchema,
  addPaymentMethodSchema,
  updatePaymentMethodSchema
};
