
// import { useState, useRef, useEffect } from "react";
// import aiService from "../services/aiService";

// const suggestedQuestions = [
//   "What is LBW in cricket?",
//   "Explain the powerplay rules.",
//   "What is the difference between ODI and T20?",
//   "What is a hat-trick?",
// ];

// function AskMatch() {
//   const [messages, setMessages] = useState([
//     {
//       role: "assistant",
//       text: "Hey! I'm your Krikbuzz Live cricket assistant. Ask me anything about cricket, players, teams or rules!",
//     },
//   ]);

//   const [question, setQuestion] = useState("");
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState("");

//   const messagesEndRef = useRef(null);

//   useEffect(() => {
//     messagesEndRef.current?.scrollIntoView({
//       behavior: "smooth",
//     });
//   }, [messages, loading]);

//   const handleAsk = async (e) => {
//     e.preventDefault();

//     const trimmedQuestion = question.trim();

//     if (!trimmedQuestion || loading) return;

//     if (trimmedQuestion.length > 500) {
//       setError("Question cannot exceed 500 characters.");
//       return;
//     }

//     setError("");
//     setQuestion("");

//     setMessages((previous) => [
//       ...previous,
//       {
//         role: "user",
//         text: trimmedQuestion,
//       },
//     ]);

//     setLoading(true);

//     try {
//       const response = await aiService.askQuestion(
//         trimmedQuestion
//       );

//       setMessages((previous) => [
//         ...previous,
//         {
//           role: "assistant",
//           text: response.answer,
//         },
//       ]);
//     } catch (err) {
//       setError(
//         err.message || "Unable to get an answer. Please try again."
//       );
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleSuggestion = (text) => {
//     setQuestion(text);
//   };

//   return (
//     <section className="space-y-6">
//       {/* Header */}
//       <div>
//         <p className="text-xs font-semibold tracking-widest text-[#B6F34A]">
//           AI ASSISTANT
//         </p>

//         <h1 className="mt-2 text-2xl font-bold">
//           Ask the Match
//         </h1>

//         <p className="mt-2 text-sm text-gray-500">
//           Your AI-powered cricket assistant.
//         </p>
//       </div>

//       {/* Chat container */}
//       <div className="flex min-h-[500px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#111827]">

//         {/* Chat header */}
//         <div className="flex items-center gap-3 border-b border-white/10 p-4">
//           <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#B6F34A] text-xl text-black">
//             ✦
//           </div>

//           <div>
//             <p className="font-semibold">Krikbuzz AI</p>
//             <p className="text-xs text-green-400">
//               Cricket Assistant
//             </p>
//           </div>
//         </div>

//         {/* Messages */}
//         <div className="flex-1 space-y-4 overflow-y-auto p-4">
//           {messages.map((message, index) => (
//             <div
//               key={index}
//               className={`flex ${
//                 message.role === "user"
//                   ? "justify-end"
//                   : "justify-start"
//               }`}
//             >
//               <div
//                 className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${
//                   message.role === "user"
//                     ? "bg-[#B6F34A] text-black"
//                     : "bg-white/5 text-gray-200"
//                 }`}
//               >
//                 {message.text}
//               </div>
//             </div>
//           ))}

//           {loading && (
//             <div className="flex justify-start">
//               <div className="rounded-2xl bg-white/5 px-4 py-3 text-sm text-gray-400">
//                 Krikbuzz AI is thinking...
//               </div>
//             </div>
//           )}

//           <div ref={messagesEndRef} />
//         </div>

//         {/* Suggestions */}
//         {messages.length === 1 && (
//           <div className="space-y-2 px-4 pb-4">
//             <p className="text-xs text-gray-500">
//               TRY ASKING
//             </p>

//             <div className="flex flex-wrap gap-2">
//               {suggestedQuestions.map((item) => (
//                 <button
//                   key={item}
//                   type="button"
//                   onClick={() => handleSuggestion(item)}
//                   className="rounded-full border border-white/10 px-3 py-2 text-xs text-gray-300 transition hover:border-[#B6F34A] hover:text-[#B6F34A]"
//                 >
//                   {item}
//                 </button>
//               ))}
//             </div>
//           </div>
//         )}

//         {/* Input */}
//         <form
//           onSubmit={handleAsk}
//           className="border-t border-white/10 p-4"
//         >
//           {error && (
//             <p className="mb-3 text-xs text-red-400">
//               {error}
//             </p>
//           )}

//           <div className="flex gap-2">
//             <input
//               type="text"
//               value={question}
//               onChange={(e) => setQuestion(e.target.value)}
//               maxLength={500}
//               disabled={loading}
//               placeholder="Ask a cricket question..."
//               className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0B1120] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-500 focus:border-[#B6F34A]"
//             />

//             <button
//               type="submit"
//               disabled={loading || !question.trim()}
//               className="rounded-xl bg-[#B6F34A] px-5 font-semibold text-black transition hover:bg-[#a5df38] disabled:cursor-not-allowed disabled:opacity-40"
//             >
//               {loading ? "..." : "Send"}
//             </button>
//           </div>

//           <p className="mt-2 text-right text-xs text-gray-600">
//             Cricket questions only · {question.length}/500
//           </p>
//         </form>
//       </div>
//     </section>
//   );
// }

// export default AskMatch;




import { useState, useRef, useEffect } from "react";
import aiService from "../services/aiService";

const suggestedQuestions = [
  "What is LBW in cricket?",
  "Explain the powerplay rules.",
  "What is the difference between ODI and T20?",
  "What is a hat-trick?",
];

function AskMatch() {
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [error, setError] = useState("");

  const messagesEndRef = useRef(null);

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const response = await aiService.getHistory();

        const historyMessages = response.conversations.flatMap(
          (conversation) => [
            {
              role: "user",
              text: conversation.question,
            },
            {
              role: "assistant",
              text: conversation.answer,
            },
          ]
        );

        setMessages(historyMessages);
      } catch (err) {
        setError(
          err.message || "Unable to load conversation history."
        );
      } finally {
        setHistoryLoading(false);
      }
    };

    loadHistory();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  const handleAsk = async (e) => {
    e.preventDefault();

    const trimmedQuestion = question.trim();

    if (!trimmedQuestion || loading) return;

    if (trimmedQuestion.length > 500) {
      setError("Question cannot exceed 500 characters.");
      return;
    }

    setError("");
    setQuestion("");
    setLoading(true);

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        text: trimmedQuestion,
      },
    ]);

    try {
      const response = await aiService.askQuestion(
        trimmedQuestion
      );

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          text: response.answer,
        },
      ]);
    } catch (err) {
      setError(
        err.message || "Unable to get an answer. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSuggestion = (text) => {
    setQuestion(text);
  };

  return (
    <section className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-widest text-[#B6F34A]">
          AI ASSISTANT
        </p>

        <h1 className="mt-2 text-2xl font-bold">
          Ask the Match
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          Your AI-powered cricket assistant.
        </p>
      </div>

      <div className="flex min-h-[500px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#111827]">
        <div className="flex items-center gap-3 border-b border-white/10 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#B6F34A] text-xl text-black">
            ✦
          </div>

          <div>
            <p className="font-semibold">Krikbuzz AI</p>
            <p className="text-xs text-green-400">
              Cricket Assistant
            </p>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {historyLoading ? (
            <p className="text-center text-sm text-gray-400">
              Loading conversation...
            </p>
          ) : (
            <>
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex ${
                    message.role === "user"
                      ? "justify-end"
                      : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      message.role === "user"
                        ? "bg-[#B6F34A] text-black"
                        : "bg-white/5 text-gray-200"
                    }`}
                  >
                    {message.text}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="rounded-2xl bg-white/5 px-4 py-3 text-sm text-gray-400">
                    Krikbuzz AI is thinking...
                  </div>
                </div>
              )}

              {messages.length === 0 && (
                <div className="space-y-2 pt-4">
                  <p className="text-sm text-gray-400">
                    Hey! I'm your Krikbuzz Live cricket assistant.
                    Ask me anything about cricket, players, teams or rules!
                  </p>
                </div>
              )}
            </>
          )}

          <div ref={messagesEndRef} />
        </div>

        {!historyLoading && messages.length === 0 && (
          <div className="space-y-2 px-4 pb-4">
            <p className="text-xs text-gray-500">
              TRY ASKING
            </p>

            <div className="flex flex-wrap gap-2">
              {suggestedQuestions.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => handleSuggestion(item)}
                  className="rounded-full border border-white/10 px-3 py-2 text-xs text-gray-300 transition hover:border-[#B6F34A] hover:text-[#B6F34A]"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        )}

        <form
          onSubmit={handleAsk}
          className="border-t border-white/10 p-4"
        >
          {error && (
            <p className="mb-3 text-xs text-red-400">
              {error}
            </p>
          )}

          <div className="flex gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              maxLength={500}
              disabled={loading || historyLoading}
              placeholder="Ask a cricket question..."
              className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0B1120] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-500 focus:border-[#B6F34A]"
            />

            <button
              type="submit"
              disabled={
                loading ||
                historyLoading ||
                !question.trim()
              }
              className="rounded-xl bg-[#B6F34A] px-5 font-semibold text-black transition hover:bg-[#a5df38] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {loading ? "..." : "Send"}
            </button>
          </div>

          <p className="mt-2 text-right text-xs text-gray-600">
            Cricket questions only · {question.length}/500
          </p>
        </form>
      </div>
    </section>
  );
}

export default AskMatch;
