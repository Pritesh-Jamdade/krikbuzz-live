import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";

const WS_URL =
  import.meta.env.VITE_WS_URL || "ws://localhost:5000/ws";

function FanChat() {
  const { token, user } = useAuth();

  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);

  // Establish authenticated WebSocket connection.
  
useEffect(() => {
    if (!token) {
      return;
    }

  let socket;
  let reconnectTimer;
  let isUnmounted = false;
  // let reconnectAttempts = 0;

  const connect = () => {
    if (isUnmounted) return;

    setLoading(true);

    const params = new URLSearchParams({
      matchId: "demo",
      since: "0",
      token,
    });

    socket = new WebSocket(`${WS_URL}?${params.toString()}`);
    socketRef.current = socket;

    socket.onopen = () => {
      if (isUnmounted) return;

      // reconnectAttempts = 0;
      setConnected(true);
      setLoading(false);
      setError("");
    };

    socket.onmessage = (event) => {
      if (isUnmounted) return;

      try {
        const data = JSON.parse(event.data);

        if (data.type === "chat_history") {
          setMessages(data.messages || []);
        }

        if (data.type === "chat_message") {
          setMessages((previous) => {
            const exists = previous.some(
              (item) => item._id === data.message._id
            );

            return exists
              ? previous
              : [...previous, data.message];
          });
        }

        if (data.type === "chat_error") {
          setError(data.message);
        }
      } catch (err) {
        console.error("Chat message parsing failed:", err);
      }
    };

    socket.onerror = () => {
      if (!isUnmounted) {
        setError("Connection interrupted. Reconnecting...");
      }
    };

    socket.onclose = () => {
      if (isUnmounted) return;

      setConnected(false);
      setLoading(true);

      // reconnectAttempts += 1;

      // const delay = Math.min(
      //   1000 * Math.pow(2, reconnectAttempts - 1),
      //   10000
      // );

      const delay = 2000;

      setError("Chat disconnected. Reconnecting...");

      reconnectTimer = setTimeout(connect, delay);
    };
  };

  connect();

  return () => {
    isUnmounted = true;
    clearTimeout(reconnectTimer);

    if (socket) {
      socket.close();
    }

    socketRef.current = null;
  };
}, [token]);


  // Keep the latest message visible.
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  const sendMessage = (event) => {
    event.preventDefault();

    const trimmedMessage = message.trim();

    if (!trimmedMessage || trimmedMessage.length > 500) {
      return;
    }

    if (
      !socketRef.current ||
      socketRef.current.readyState !== WebSocket.OPEN
    ) {
      setError("Chat is disconnected. Please try again.");
      return;
    }

    socketRef.current.send(
      JSON.stringify({
        type: "chat_message",
        message: trimmedMessage,
      })
    );

    setMessage("");
    setError("");
  };

  return (
    <section className="flex flex-col">
      <p className="text-xs font-semibold text-[#B6F34A]">
        COMMUNITY
      </p>

      <h1 className="mt-2 text-2xl font-bold">
        Fan Chat
      </h1>

      <div className="mt-2 flex items-center gap-2 text-sm">
        <span
          className={`h-2 w-2 rounded-full ${
            connected ? "bg-green-500" : "bg-red-500"
          }`}
        />

        <span className="text-gray-400">
         {!token
            ? "Please log in to use Fan Chat."
            : loading
            ? "Connecting..."
            : connected
            ? "Connected to live chat"
            : "Disconnected"}
        </span>
      </div>

      <div className="mt-6 flex h-[60vh] min-h-[400px] flex-col rounded-2xl border border-white/10 bg-[#111827]">
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {messages.length === 0 && !loading && (
            <div className="flex h-full items-center justify-center text-center">
              <div>
                <p className="font-medium text-gray-300">
                  No messages yet
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  Start the conversation with other cricket fans!
                </p>
              </div>
            </div>
          )}

          {messages.map((item) => {
            const isOwnMessage =
              String(item.userId) === String(user?._id);

            return (
              <div
                key={item._id}
                className={`flex ${
                  isOwnMessage ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                    isOwnMessage
                      ? "bg-[#B6F34A] text-black"
                      : "bg-[#1F2937] text-white"
                  }`}
                >
                  <p className="mb-1 text-xs font-semibold opacity-70">
                    {isOwnMessage ? "You" : item.username}
                  </p>

                  <p className="break-words text-sm">
                    {item.message}
                  </p>

                  <p className="mt-2 text-right text-[10px] opacity-60">
                    {new Date(item.createdAt).toLocaleTimeString(
                      [],
                      {
                        hour: "2-digit",
                        minute: "2-digit",
                      }
                    )}
                  </p>
                </div>
              </div>
            );
          })}

          <div ref={messagesEndRef} />
        </div>

        <form
          onSubmit={sendMessage}
          className="flex gap-2 border-t border-white/10 p-3"
        >
          <input
            type="text"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Share your thoughts..."
            maxLength={500}
            disabled={!connected}
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0B1220] px-4 py-3 text-sm text-white outline-none focus:border-[#B6F34A] disabled:opacity-50"
          />

          <button
            type="submit"
            disabled={!connected || !message.trim()}
            className="rounded-xl bg-[#B6F34A] px-5 font-semibold text-black disabled:cursor-not-allowed disabled:opacity-40"
          >
            Send
          </button>
        </form>
      </div>

      {error && (
        <p className="mt-3 text-sm text-red-400">
          {error}
        </p>
      )}

      <p className="mt-2 text-xs text-gray-500">
        Maximum 500 characters per message.
      </p>
    </section>
  );
}

export default FanChat;
