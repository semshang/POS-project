process.env.TZ = "Asia/Kathmandu";
const express = require("express");
const connectDB = require("./config/database");
const config = require("./config/config");
const validateEnv = require("./config/envValidator");
validateEnv();

const globalErrorHandler = require("./middlewares/globalErrorHandler");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const User = require("./models/userModel");
const app = express();
// Behind a reverse proxy (nginx/Caddy/hosting load balancer) in production,
// trust the first proxy hop so express-rate-limit keys on the real client IP
// (X-Forwarded-For) and `secure` cookies are honored. Match the number to the
// count of proxies in front of the app (documented in DEPLOYMENT.md).
app.set("trust proxy", 1);


const mongoose = require("mongoose");
const PORT = config.port;
connectDB().then(async () => {
    try {
        const session = await mongoose.startSession();
        session.startTransaction();
        // Run a dummy command to force the server to evaluate transaction support
        await mongoose.connection.db.collection('system.profile').findOne({}, { session });
        await session.abortTransaction();
        session.endSession();
        app.set("supportsTransactions", true);
        console.log("✅ MongoDB supports transactions.");
    } catch (error) {
        if (error.code === 20 || (error.message && error.message.includes("Transaction"))) {
            console.warn("\n=======================================================");
            console.warn("WARNING: MongoDB is not running as a replica set — ");
            console.warn("reservation booking will use non-transactional fallback logic, ");
            console.warn("which has a small race-condition window under very high concurrent load.");
            console.warn("Convert to a single-node replica set for full protection: ");
            console.warn("https://www.mongodb.com/docs/manual/tutorial/convert-standalone-to-replica-set/");
            console.warn("=======================================================\n");
            app.set("supportsTransactions", false);
        } else {
            console.error("Error checking transaction support:", error);
            app.set("supportsTransactions", false);
        }
    }
});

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
app.use('/api/payment/webhook-verification', express.raw({ type: 'application/json' }));
const compression = require("compression");
app.use(compression());
// express-status-monitor was removed: it bundles its own socket.io v2 and
// lazily attaches it to the default "/socket.io" path, hijacking the app's
// socket.io v4 handshake and breaking realtime for the mobile client
// (clients saw connect_error "server error"). Health is covered by /api/health.
app.use(express.json({ limit: "1mb" })); // parse JSON bodies; cap size (image uploads use multer/multipart, not JSON)
app.use(cookieParser());

const morgan = require("morgan");
const logger = require("./utils/logger");

app.use(morgan('combined', { stream: { write: message => logger.info(message.trim()) } }));


// Root Endpoint
app.get("/", (req,res) => {
    res.json({message : "Hello from POS Server!"});
});

app.get('/api/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    uptime: process.uptime(), 
    timestamp: new Date().toISOString() 
  });
});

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



const activityLogRoute = require("./routes/activityLogRoute");
const roleRoute = require("./routes/roleRoute");

// Server Setup with Socket.io
const http = require("http");
const { Server } = require("socket.io");

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        // Use the same allowlist as the REST API (allowedOrigins above) instead
        // of reflecting any origin. Native mobile clients send no Origin header
        // during the socket handshake and remain allowed.
        origin: function (origin, callback) {
            if (!origin || allowedOrigins.includes(origin)) {
                callback(null, true);
            } else {
                callback(new Error("Not allowed by CORS"));
            }
        },
        methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
        credentials: true
    }
});

// Socket.io Authentication Middleware
io.use(async (socket, next) => {
    try {
        let token = socket.handshake.auth?.token;
        if (!token && socket.handshake.headers?.authorization?.startsWith("Bearer ")) {
            token = socket.handshake.headers.authorization.split(" ")[1];
        }
        
        // Optionally fallback to cookie if needed:
        if (!token && socket.request.headers.cookie) {
            // Note: parsing cookie manually or relying on client to pass in auth
            const cookies = socket.request.headers.cookie.split(";").map(c => c.trim());
            const accessTokenCookie = cookies.find(c => c.startsWith("accessToken="));
            if (accessTokenCookie) {
                token = accessTokenCookie.split("=")[1];
            }
        }

        if (!token) {
            return next(new Error("Authentication error: Token missing"));
        }

        const decoded = jwt.verify(token, config.accessTokenSecret);
        
        const user = await User.findById(decoded._id).populate("role");
        if (!user) {
            return next(new Error("Authentication error: User not found"));
        }

        if (user.isEnabled !== true) {
            return next(new Error("Authentication error: User account is disabled or invalid."));
        }

        if (!user.outlet) {
            return next(new Error("Authentication error: User has no assigned outlet"));
        }

        const roleName = user.role?.name;
        if (!roleName || typeof roleName !== 'string' || roleName.trim() === '') {
            return next(new Error("Authentication error: User has no valid assigned role"));
        }

        // Store trusted info
        socket.data.userId = user._id.toString();
        socket.data.outletId = user.outlet.toString();
        socket.data.roleName = roleName;

        next();
    } catch (error) {
        console.error("Socket authentication error:", error.message);
        next(new Error("Authentication error: Invalid token"));
    }
});

// Socket.io connection handling
io.on("connection", (socket) => {
    console.log(`🔌 Client connected: ${socket.id} (User: ${socket.data.userId})`);
    
    // Automatically join trusted rooms based on authenticated data
    const outletId = socket.data.outletId;
    const roleRoom = `${outletId}_${socket.data.roleName}`;
    
    socket.join(outletId);
    socket.join(roleRoom);
    
    console.log(`Socket ${socket.id} auto-joined outlet: ${outletId} and role: ${roleRoom}`);

    socket.on("disconnect", () => {
        console.log(`🔌 Client disconnected: ${socket.id} (User: ${socket.data.userId})`);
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
    module.exports = { app, server };
    // triggered nodemon restart
    console.log(`☑️  POS Server is listening on port ${PORT}`);
});

const gracefulShutdown = () => {
  console.log('Received shutdown signal. Closing HTTP server...');
  server.close(() => {
    console.log('HTTP server closed.');
    mongoose.connection.close(false).then(() => {
      console.log('MongoDB connection closed.');
      process.exit(0);
    }).catch(err => {
      console.error('Error closing MongoDB connection', err);
      process.exit(1);
    });
  });
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);