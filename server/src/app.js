const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");

const matchRoutes = require("./routes/matchRoutes");

const predictionRoutes = require("./routes/predictionRoutes");

const aiRoutes = require("./routes/aiRoutes");

const app = express();

const allowedOrigins = [
  "http://localhost:5173",
  "https://krikbuzz-live-fd59zv6sa-pritesh17.vercel.app",
  "https://krikbuzz-live-teal-five.vercel.app",
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
}));

app.use(express.json({ limit: "10kb" }));

app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok"
  });
});

app.use("/api/auth", authRoutes);

app.use("/api/matches", matchRoutes);

app.use("/api/matches", predictionRoutes);

app.use("/api/ai", aiRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found"
  });
});


app.use((err, req, res, next) => {
  console.error(err);

  res.status(500).json({
    success: false,
    message: "Internal server error"
  });
});



module.exports = app;