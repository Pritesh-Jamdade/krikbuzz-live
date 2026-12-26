
require("dotenv").config();

const http = require("http");

const app = require("./app");
const connectDB = require("./config/db");

const { attachWebSocket } = require("./websocket/websocketHub");
const { startSimulator } = require("./simulator/simulatorService");

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectDB();

    // Create HTTP server
    const server = http.createServer(app);

    // Attach WebSocket hub
    attachWebSocket(server);

    // Start HTTP server
    server.listen(PORT, () => {
      console.log(`Krikbuzz Live server running on port ${PORT}`);
      console.log(`WebSocket endpoint: ws://localhost:${PORT}/ws`);

      // Automatically start demo match simulator
      startSimulator("demo").catch((error) => {
        console.error(
          "Failed to start demo simulator:",
          error.message
        );
      });
    });

  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
