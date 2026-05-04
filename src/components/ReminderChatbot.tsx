import React, { useState, useRef, useEffect } from "react";
import { Send, Bot, User } from "lucide-react";
import axios from "axios";

interface Message {
  id: string;
  text: string;
  sender: "user" | "bot";
  timestamp: Date;
}

const ReminderChatbot: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose,
}) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      text: "Hello! I'm your Medication Reminder Agent. How can I help you today?",
      sender: "bot",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: input,
      sender: "user",
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");

    try {
      let botResponse = "";
      const userInput = input.toLowerCase();

      // Check if user wants to add a medicine
      const addMedicineKeywords = [
        "add medicine",
        "add a medicine",
        "new medicine",
        "add my medicine",
      ];
      const medicineIntent =
        addMedicineKeywords.some((keyword) => userInput.includes(keyword)) ||
        (/\badd\s+\w+/i.test(input) &&
          /(mg|tablet|tablets|dose|daily|weekly|twice|once|times|pill|pills)/i.test(
            input,
          ));

      if (medicineIntent) {
        // Use Gemini to parse and add medicine
        const addRes = await axios.post(
          "http://localhost:5035/api/user/chatbot-add-medicine",
          { message: input },
        );
        botResponse = addRes.data.message;
      } else if (
        userInput.includes("how am i doing") ||
        userInput.includes("adherence") ||
        userInput.includes("my progress")
      ) {
        // Get adherence stats
        const historyRes = await axios.get(
          "http://localhost:5035/api/user/adherence-history",
        );
        const history = historyRes.data;
        const taken = history.filter((h: any) => h.action === "taken").length;
        const total = history.length;
        const percentage = total > 0 ? Math.round((taken / total) * 100) : 0;
        botResponse = `You've taken ${taken} out of ${total} reminders (${percentage}%). Keep it up!`;
      } else if (
        userInput.includes("suggest time") ||
        userInput.includes("better time")
      ) {
        // Get suggestion
        const suggestionRes = await axios.get(
          "http://localhost:5035/api/user/reminder-suggestions",
        );
        const { suggestedHour } = suggestionRes.data;
        botResponse = `Based on your history, I suggest setting reminders around ${suggestedHour}:00.`;
      } else if (
        userInput.includes("remind me") ||
        userInput.includes("set reminder") ||
        userInput.includes("reminder")
      ) {
        // Use local reminder endpoint for reminders
        const reminderRes = await axios.post(
          "http://localhost:5035/api/user/chatbot-add-reminder",
          { text: input },
        );
        botResponse = reminderRes.data.message;
      } else {
        // Default: Use Gemini for general queries
        const chatRes = await axios.post(
          "http://localhost:5035/api/user/gemini-chat",
          { message: input },
        );
        botResponse = chatRes.data.response;
      }

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: botResponse,
        sender: "bot",
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (error) {
      console.error("Chatbot error:", error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: "Sorry, I couldn't process that. Please try again.",
        sender: "bot",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-4 right-4 w-96 h-96 bg-white rounded-lg shadow-lg border border-gray-200 flex flex-col z-50">
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <div className="flex items-center space-x-2">
          <Bot className="w-6 h-6 text-blue-500" />
          <span className="font-semibold text-gray-800">Medication Agent</span>
        </div>
        <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
          &times;
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-xs p-3 rounded-lg ${
                msg.sender === "user"
                  ? "bg-blue-500 text-white"
                  : "bg-gray-100 text-gray-800"
              }`}
            >
              <div className="flex items-center space-x-2 mb-1">
                {msg.sender === "user" ? (
                  <User className="w-4 h-4" />
                ) : (
                  <Bot className="w-4 h-4" />
                )}
                <span className="text-xs opacity-75">
                  {msg.timestamp.toLocaleTimeString()}
                </span>
              </div>
              {msg.text}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 border-t border-gray-200">
        <div className="flex space-x-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && handleSend()}
            placeholder="Type your message..."
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={handleSend}
            className="bg-blue-500 text-white p-2 rounded-lg hover:bg-blue-600"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReminderChatbot;
