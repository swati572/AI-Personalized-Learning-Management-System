
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const mongoose = require("mongoose");

// Load environment variables FIRST
const envResult = dotenv.config();

if (envResult.error) {
  console.error("Error loading .env file:", envResult.error.message);
} else {
  console.log(".env file loaded successfully!");
}

// Check email configuration safely
console.log(
  "Email configured:",
  process.env.EMAIL_USER ? "true" : "false"
);

console.log(
  "App password configured:",
  process.env.EMAIL_PASS ? "true" : "false"
);

// Import routes AFTER loading environment variables
const authRoutes = require("./routes/authRoutes");
const aiRoutes = require("./routes/aiRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Authentication routes
app.use("/api/auth", authRoutes);

// AI Assistant routes
app.use("/api/ai", aiRoutes);

// Welcome route
app.get("/", (req, res) => {
  res.send("Welcome to AI-LMS Backend Server!");
});

// Test API route
app.get("/api/test", (req, res) => {
  res.json({
    success: true,
    message: "AI-LMS Backend is working successfully!"
  });
});

// Server port
const PORT = process.env.PORT || 5000;

// Connect MongoDB and start server
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB Connected Successfully!");

    app.listen(PORT, () => {
      console.log(`AI-LMS Server running on port ${PORT}`);
      console.log("Ollama AI Assistant route is ready!");

      if (
        process.env.EMAIL_USER &&
        process.env.EMAIL_PASS
      ) {
        console.log("SmartLearn email configuration is ready!");
      } else {
        console.log("WARNING: SmartLearn email credentials are missing!");
      }
    });
  })
  .catch((error) => {
    console.error("MongoDB Connection Error:", error.message);
  });
