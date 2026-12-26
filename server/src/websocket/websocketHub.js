
const { WebSocketServer, WebSocket } = require("ws");
const jwt = require("jsonwebtoken");

const Match = require("../models/Match");
const Ball = require("../models/Ball");

const User = require("../models/User");
const ChatMessage = require("../models/ChatMessage");

const {
  moderateChatMessage,
} = require("../services/geminiService");

const clientsByMatch = new Map();

const sendJSON = (ws, data) => {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(data));
  }
};

// Add a connected client to its match room
const addClient = (matchId, ws) => {
  if (!clientsByMatch.has(matchId)) {
    clientsByMatch.set(matchId, new Set());
  }

  clientsByMatch.get(matchId).add(ws);
};

// Remove a disconnected client
const removeClient = (matchId, ws) => {
  const clients = clientsByMatch.get(matchId);

  if (!clients) return;

  clients.delete(ws);

  if (clients.size === 0) {
    clientsByMatch.delete(matchId);
  }
};

// Deliver balls in sequence order, even if events arrive out of order
const enqueueBall = (ws, ball) => {
  if (ws.readyState !== WebSocket.OPEN) return;

  const seq = Number(ball.seq);

  if (!Number.isSafeInteger(seq) || seq < ws.expectedSeq) {
    return;
  }

  ws.pendingBalls.set(seq, ball);

  while (ws.pendingBalls.has(ws.expectedSeq)) {
    const nextBall = ws.pendingBalls.get(ws.expectedSeq);

    ws.pendingBalls.delete(ws.expectedSeq);

    sendJSON(ws, nextBall);

    ws.expectedSeq += 1;
  }
};

// Broadcast a newly recorded ball to all clients watching that match
const broadcastBall = (ball) => {
  const matchId = ball.matchId?.toString();

  if (!matchId) return;

  const clients = clientsByMatch.get(matchId);

  if (!clients) return;

  const ballData = typeof ball.toObject === "function"
    ? ball.toObject()
    : ball;

  const message = {
    type: "ball",
    ...ballData,
    matchId
  };

  for (const client of clients) {
    enqueueBall(client, message);
  }
};


const broadcastCommentaryUpdate = (ball) => {
  const matchId = ball.matchId?.toString();

  if (!matchId) return;

  const clients = clientsByMatch.get(matchId);

  if (!clients) return;

  const message = {
    type: "commentary_update",
    matchId,
    ballId: ball._id?.toString(),
    seq: ball.seq,
    commentary: ball.commentary,
    commentaryStatus: ball.commentaryStatus
  };

  for (const client of clients) {
    sendJSON(client, message);
  }
};


const handleChatMessage = async (ws, data) => {
  try {
    if (typeof data.message !== "string") {
      return sendJSON(ws, {
        type: "chat_error",
        message: "Invalid message.",
      });
    }

    const message = data.message.trim();


const now = Date.now();

if (!ws.chatMessageTimestamps) {
  ws.chatMessageTimestamps = [];
}

// Keep only messages sent within the last 10 seconds.
ws.chatMessageTimestamps =
  ws.chatMessageTimestamps.filter(
    (timestamp) => now - timestamp < 10000
  );

if (ws.chatMessageTimestamps.length >= 5) {
  return sendJSON(ws, {
    type: "chat_error",
    message: "You're sending messages too quickly. Please wait a few seconds.",
  });
}

ws.chatMessageTimestamps.push(now);


    if (!message || message.length > 500) {
      return sendJSON(ws, {
        type: "chat_error",
        message: "Message must contain 1 to 500 characters.",
      });
    }
    
  // Moderate the message before saving or broadcasting.
  const moderation = await moderateChatMessage(message);

  if (!moderation.allowed) {
    return sendJSON(ws, {
      type: "chat_error",
      message: "Your message was blocked by chat moderation.",
    });
  }

    // Fetch the authenticated user from MongoDB.
    const user = await User.findById(ws.user.id).select("name");

    if (!user) {
      return sendJSON(ws, {
        type: "chat_error",
        message: "User not found. Please log in again.",
      });
    }

    // Save the message before broadcasting it.
    const savedMessage = await ChatMessage.create({
      matchId: ws.matchId,
      userId: user._id,
      username: user.name,
      message,
    });

    const chatPayload = {
      type: "chat_message",
      message: {
        _id: savedMessage._id,
        matchId: savedMessage.matchId,
        userId: savedMessage.userId,
        username: savedMessage.username,
        message: savedMessage.message,
        createdAt: savedMessage.createdAt,
      },
    };

    // Broadcast only to users connected to this match.
    const clients = clientsByMatch.get(ws.matchId);

    if (clients) {
      for (const client of clients) {
        sendJSON(client, chatPayload);
      }
    }
  } catch (error) {
    console.error("Chat message error:", error.message);

    sendJSON(ws, {
      type: "chat_error",
      message: "Unable to send message. Please try again.",
    });
  }
};



const sendChatHistory = async (ws) => {
  try {
    const messages = await ChatMessage.find({
      matchId: ws.matchId,
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    if (ws.readyState !== WebSocket.OPEN) return;

    sendJSON(ws, {
      type: "chat_history",
      messages: messages.reverse(),
    });
  } catch (error) {
    console.error("Chat history error:", error.message);

    sendJSON(ws, {
      type: "chat_error",
      message: "Unable to load chat history.",
    });
  }
};



// Replay persisted balls after the client's last sequence
const replayMissedBalls = async (ws, matchId, since) => {
  try {
    const cursor = Ball.find({
      matchId,
      seq: { $gt: since }
    })
      .sort({ seq: 1 })
      .lean()
      .cursor();

    for await (const ball of cursor) {
      if (ws.readyState !== WebSocket.OPEN) {
        break;
      }

      enqueueBall(ws, {
        type: "ball",
        ...ball,
        matchId
      });
    }
  } catch (error) {
    console.error("WebSocket replay failed:", error.message);

    sendJSON(ws, {
      type: "error",
      message: "Unable to replay missed balls"
    });

    ws.close(1011, "Replay failed");
  }
};

// Attach WebSocket server to the existing HTTP server
const attachWebSocket = (server) => {
  const wss = new WebSocketServer({
    noServer: true
  });

  server.on("upgrade", async (request, socket, head) => {
    try {
      const url = new URL(
        request.url,
        `http://${request.headers.host}`
      );

      // Accept only the required WebSocket endpoint
      if (url.pathname !== "/ws") {
        socket.destroy();
        return;
      }

      const matchId = url.searchParams.get("matchId");
      const sinceValue = url.searchParams.get("since") ?? "0";
      const token = url.searchParams.get("token");

      if (!matchId || !token) {
        socket.write(
          "HTTP/1.1 400 Bad Request\r\n\r\n"
        );
        socket.destroy();
        return;
      }

      if (!/^\d+$/.test(sinceValue)) {
        socket.write(
          "HTTP/1.1 400 Bad Request\r\n\r\n"
        );
        socket.destroy();
        return;
      }

      const since = Number(sinceValue);

      if (!Number.isSafeInteger(since)) {
        socket.write(
          "HTTP/1.1 400 Bad Request\r\n\r\n"
        );
        socket.destroy();
        return;
      }

      // Authenticate the connection
      if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is not configured");
      }

      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET
      );

      if (!decoded.sub) {
        socket.write(
          "HTTP/1.1 401 Unauthorized\r\n\r\n"
        );
        socket.destroy();
        return;
      }

      // Verify that the requested match exists
      const matchExists = await Match.exists({
        _id: matchId
      });

      if (!matchExists) {
        socket.write(
          "HTTP/1.1 404 Not Found\r\n\r\n"
        );
        socket.destroy();
        return;
      }

      // Complete the WebSocket handshake
      wss.handleUpgrade(request, socket, head, (ws) => {
        ws.matchId = matchId;
        ws.user = {
          id: decoded.sub,
          role: decoded.role
        };

        ws.expectedSeq = since + 1;
        ws.pendingBalls = new Map();

        wss.emit("connection", ws, request);
      });

    } catch (error) {
      if (error.name === "JsonWebTokenError" ||
          error.name === "TokenExpiredError") {
        socket.write(
          "HTTP/1.1 401 Unauthorized\r\n\r\n"
        );
      } else {
        console.error("WebSocket handshake failed:", error.message);

        socket.write(
          "HTTP/1.1 500 Internal Server Error\r\n\r\n"
        );
      }

      socket.destroy();
    }
  });

  wss.on("connection", (ws) => {
    const matchId = ws.matchId;

    addClient(matchId, ws);


    sendChatHistory(ws);


    console.log(
      `WebSocket connected: user=${ws.user.id}, match=${matchId}`
    );

    // Register first, then replay.
    // Live events and replay events both enter the sequence queue.
    replayMissedBalls(
      ws,
      matchId,
      ws.expectedSeq - 1
    );


ws.on("message", async (rawMessage) => {
  try {
    const data = JSON.parse(rawMessage.toString());

    if (data.type === "chat_message") {
      await handleChatMessage(ws, data);
      return;
    }

    sendJSON(ws, {
      type: "error",
      message: "Unsupported WebSocket event.",
    });
  } catch (error) {
    sendJSON(ws, {
      type: "chat_error",
      message: "Invalid message format.",
    });
  }
});



    ws.on("close", () => {
      removeClient(matchId, ws);

      console.log(
        `WebSocket disconnected: user=${ws.user.id}, match=${matchId}`
      );
    });

    ws.on("error", (error) => {
      console.error("WebSocket client error:", error.message);
    });
  });

  console.log("WebSocket hub attached");

  return wss;
};

module.exports = {
  attachWebSocket,
  broadcastBall,
  broadcastCommentaryUpdate
};
