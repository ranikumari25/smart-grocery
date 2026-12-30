
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const connectDB = require("./config/db");
const { logGeminiDiagnostics } = require("./config/geminiConfig");

const app = express();

// ===============================
// CORS CONFIGURATION
// ===============================

const envOrigins = (process.env.FRONTEND_URL || "")
    .split(",")
    .map(origin => origin.trim())
    .filter(Boolean);

const allowedOrigins = [
    "http://127.0.0.1:5500",
    "http://localhost:5500",
    ...envOrigins
];

const localOriginPattern = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

const corsOptions = {
    origin: function (origin, callback) {

        // Allow requests without origin (e.g. curl, Postman, server-to-server)
        if (!origin) {
            return callback(null, true);
        }

        if (allowedOrigins.includes(origin) || localOriginPattern.test(origin)) {
            return callback(null, origin);
        }

        return callback(null, false);
    },

    credentials: true,

    methods: [
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS"
    ],

    allowedHeaders: [
        "Content-Type",
        "Authorization"
    ],

    optionsSuccessStatus: 204
};

app.use(cors(corsOptions));

// ===============================
// MIDDLEWARE
// ===============================

app.use(express.json());
app.use(cookieParser());

// ===============================
// HOME ROUTE
// ===============================

app.get("/", (req, res) => {
    res.send("Smart Grocery Backend is Running");
});

// ===============================
// API ROUTES
// ===============================

const authRoutes = require("./routes/authRoutes");
const groceryRoutes = require("./routes/groceryRoutes");
const consumptionRoutes = require("./routes/consumptionRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const chatbotRoutes = require("./routes/chatbotRoutes");

// Route Configuration
app.use("/api/auth", authRoutes);
app.use("/api/groceries", groceryRoutes);
app.use("/api/consumption", consumptionRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/chatbot", chatbotRoutes);

// ===============================
// START SERVER
// ===============================

const PORT = process.env.PORT || 5000;

connectDB()
    .then(() => {

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
            logGeminiDiagnostics("startup");
        });

    })
    .catch((error) => {

        console.log(
            "Database connection failed:",
            error.message
        );

        process.exit(1);

    });
