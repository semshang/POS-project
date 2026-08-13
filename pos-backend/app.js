const express = require("express");
const connectDB = require("./config/database");
const config = require("./config/config");
const globalErrorHandler = require("./middlewares/globalErrorHandler");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const app = express();


const PORT = config.port;
connectDB();

// Security & Middlewares
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

// Set security HTTP headers. Configured to allow cross-origin image loading from /uploads
app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// General Rate Limiter (200 requests per 15 mins)
const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    message: { success: false, message: "Too many requests, please try again later." },
    standardHeaders: true,
    legacyHeaders: false,
});
app.use(generalLimiter);

const allowedOrigins = process.env.ALLOWED_ORIGINS 
    ? process.env.ALLOWED_ORIGINS.split(',') 
    : ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175', 'http://localhost:8081']; // 5173-5175 for web dev, 8081 for mobile dev

app.use(cors({
    credentials: true,
    origin: function (origin, callback) {
        // allow requests with no origin (like mobile apps or curl requests)
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            const err = new Error('Not allowed by CORS');
            err.statusCode = 403;
            callback(err);
        }
    }
}))
app.use(express.json()); // parse incoming request in json format
app.use(cookieParser());

// Custom request logger
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url} - Origin: ${req.headers.origin}`);
    next();
});


// Root Endpoint
app.get("/", (req,res) => {
    res.json({message : "Hello from POS Server!"});
})

// Static Files
const path = require("path");
app.use("/uploads", express.static(path.join(__dirname, "public/uploads")));

// Other Endpoints
app.use("/api/user", require("./routes/userRoute"));
app.use("/api/outlet", require("./routes/outletRoute"));

app.use("/api/menu", require("./routes/menuRoute"));
app.use("/api/order", require("./routes/orderRoute"));
app.use("/api/category", require("./routes/categoryRoute"));
app.use("/api/payment", require("./routes/paymentRoute"));
app.use("/api/payment-method", require("./routes/paymentMethodRoute"));
app.use("/api/dashboard", require("./routes/dashboardRoute"));
app.use("/api/room", require("./routes/roomRoute"));
app.use("/api/reservation", require("./routes/reservationRoute"));
app.use("/api/inventory", require("./routes/inventoryRoute"));
app.use("/api/supplier", require("./routes/supplierRoute"));
app.use("/api/purchase", require("./routes/purchaseRoute"));
app.use("/api/stock-movement", require("./routes/stockMovementRoute"));
app.use("/api/customer", require("./routes/customerRoute"));
app.use("/api/table", require("./routes/tableRoute"));


const activityLogRoute = require("./routes/activityLogRoute");
const roleRoute = require("./routes/roleRoute");

// Server Setup with Socket.io
const http = require("http");
const { Server } = require("socket.io");

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: allowedOrigins,
        methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
        credentials: true
    }
});

// Socket.io connection handling
io.on("connection", (socket) => {
    console.log(`🔌 Client connected: ${socket.id}`);
    
    // Join a specific outlet room
    socket.on("joinOutlet", (outletId) => {
        socket.join(outletId);
        console.log(`Socket ${socket.id} joined outlet: ${outletId}`);
    });

    // Join a specific role room within an outlet (e.g., outletId_Waiter)
    socket.on("joinRole", ({ outletId, role }) => {
        const room = `${outletId}_${role}`;
        socket.join(room);
        console.log(`Socket ${socket.id} joined role room: ${room}`);
    });

    socket.on("disconnect", () => {
        console.log(`🔌 Client disconnected: ${socket.id}`);
    });
});

// Make io accessible globally
app.set("io", io);


app.use("/api/activity-logs", activityLogRoute);
app.use("/api/role", roleRoute);
app.use("/api/reports", require("./routes/reportRoute"));

// Global Error Handler
app.use(globalErrorHandler);

// Start Server
server.listen(PORT, "0.0.0.0", () => {
    console.log(`☑️  POS Server is listening on port ${PORT}`);
});