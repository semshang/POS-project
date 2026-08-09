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
  role: z.enum(["Owner", "Manager", "Admin", "Cashier", "Waiter", "Chef", "Reception", "House Keeping"]),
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
    totalWithTax: z.number().nonnegative()
  }),
  items: z.array(z.object({
    itemId: z.string().min(1, { message: "Item ID is required" }),
    name: z.string().min(1, { message: "Item name is required" }),
    pricePerQuantity: z.number().positive(),
    quantity: z.number().int().positive(),
    price: z.number().positive(),
    specialRequest: z.string().optional()
  })).min(1, { message: "Order must contain at least one item" }),
  room: objectIdSchema.optional(),
  roomNumber: z.string().optional(),
  outlet: objectIdSchema.optional(), // Can be derived from user/request
  paymentMethod: z.string().optional(),
  paymentData: z.object({
    razorpay_order_id: z.string().optional(),
    razorpay_payment_id: z.string().optional()
  }).optional(),
  priority: z.boolean().optional(),
  isDelayed: z.boolean().optional(),
  orderDate: z.string().optional(),
  notes: z.string().optional()
});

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

module.exports = {
  registerSchema,
  loginSchema,
  outletSchema,
  orderSchema,
  categorySchema,
  menuItemSchema,
  objectIdSchema
};
