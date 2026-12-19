
import { useState, useRef, useEffect } from "react";
import "./AIAssistant.css";
import API from "./services/api";

function AIAssistant() {
  const [message, setMessage] = useState("");

  const [loading, setLoading] = useState(false);

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hello! 👋 I'm your SmartLearn AI Assistant. Ask me anything about programming, technology, or your courses. I'm here to help you learn!"
    }
  ]);

  const messagesEndRef = useRef(null);

  const suggestions = [
    "Explain Python loops",
    "What is Java?",
    "Explain machine learning",
    "Create a study plan for me"
  ];

  // Automatically scroll to the latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth"
    });
  }, [messages, loading]);

  // Send message to AI backend
  const handleSend = async (text = message) => {
    if (!text.trim() || loading) return;

    const userMessage = {
      role: "user",
      text: text.trim()
    };

    setMessages((previous) => [
      ...previous,
      userMessage
    ]);

    setMessage("");
    setLoading(true);

    try {
      const response = await API.post("/ai/chat", {
        message: text.trim()
      });

      const aiMessage = {
        role: "assistant",
        text: response.data.reply
      };

      setMessages((previous) => [
        ...previous,
        aiMessage
      ]);

    } catch (error) {
      console.error("AI Assistant Error:", error);

      const errorMessage = {
        role: "assistant",
        text:
          error.response?.data?.message ||
          "Sorry, I couldn't connect to the AI. Please check whether your backend and Ollama are running."
      };

      setMessages((previous) => [
        ...previous,
        errorMessage
      ]);

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ai-assistant-page">

      {/* AI Header */}
      <div className="ai-assistant-header">

        <div className="ai-icon">
          ✦
        </div>

        <div>
          <h1>AI Learning Assistant</h1>
          <p>Your personal AI-powered learning companion</p>
        </div>

      </div>

      {/* Chat Container */}
      <div className="ai-chat-container">

        <div className="ai-chat-heading">

          <div>
            <h2>SmartLearn AI</h2>
            <span>● Ready to help you learn</span>
          </div>

        </div>

        {/* Messages */}
        <div className="ai-messages">

          {messages.map((item, index) => (

            <div
              key={index}
              className={`ai-message ${item.role}`}
            >

              <div className="message-avatar">
                {item.role === "assistant" ? "✦" : "👤"}
              </div>

              <div className="message-content">
                {item.text}
              </div>

            </div>

          ))}

          {/* Loading Indicator */}
          {loading && (
            <div className="ai-message assistant">

              <div className="message-avatar">
                ✦
              </div>

              <div className="message-content">
                AI is thinking...
              </div>

            </div>
          )}

          <div ref={messagesEndRef} />

        </div>

        {/* Suggested Questions */}
        <div className="ai-suggestions">

          <p>Try asking:</p>

          {suggestions.map((suggestion) => (

            <button
              key={suggestion}
              onClick={() => handleSend(suggestion)}
              disabled={loading}
            >
              {suggestion}
            </button>

          ))}

        </div>

        {/* Message Input */}
        <div className="ai-input-area">

          <input
            type="text"
            placeholder="Ask your learning question..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleSend();
              }
            }}
            disabled={loading}
          />

          <button
            onClick={() => handleSend()}
            disabled={loading || !message.trim()}
          >
            {loading ? "Thinking..." : "Send ➤"}
          </button>

        </div>

      </div>

    </div>
  );
}

export default AIAssistant;
