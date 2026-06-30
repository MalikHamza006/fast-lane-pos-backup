// components/chat/LiveChat.tsx
import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Send, Bot, User, X, MessageCircle, ShoppingBag } from "lucide-react";

interface LiveChatProps {
  senderType: string;
  onBotResponse?: (message: string) => void;
  botResponses?: Record<string, string>;
  menuData?: any;
}

interface Message {
  id: string;
  text: string;
  sender: "user" | "bot";
  timestamp: Date;
}

export function LiveChat({ 
  senderType, 
  onBotResponse, 
  botResponses = {},
  menuData 
}: LiveChatProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      text: "👋 Hello! I'm your restaurant assistant. Ask me about our menu, prices, hours, or combos!",
      sender: "bot",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [isTyping, setIsTyping] = useState(false);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: input,
      sender: "user",
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsTyping(true);

    setTimeout(() => {
      const botResponse = onBotResponse ? 
        (() => {
          const response = "Let me check that for you...";
          onBotResponse(input);
          return response;
        })() : 
        "I'm here to help! Please ask about our menu, prices, hours, or combos.";

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: botResponse,
        sender: "bot",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, botMessage]);
      setIsTyping(false);
    }, 1000);
  };

  useEffect(() => {
    const responseKeys = Object.keys(botResponses);
    if (responseKeys.length > 0) {
      const lastKey = responseKeys[responseKeys.length - 1];
      const response = botResponses[lastKey];
      
      const botMessage: Message = {
        id: lastKey,
        text: response,
        sender: "bot",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, botMessage]);
      setIsTyping(false);
    }
  }, [botResponses]);

  return (
    <>
      {/* Chat Toggle Button */}
      <Button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-24 right-6 rounded-full w-14 h-14 bg-[#4a90d9] hover:bg-[#357abd] shadow-lg shadow-[#4a90d9]/30 transition-all duration-300 hover:scale-110"
      >
        {isOpen ? <X size={24} className="text-white" /> : <MessageCircle size={24} className="text-white" />}
      </Button>

      {/* Chat Window */}
      {isOpen && (
        <Card className="fixed bottom-32 right-6 w-96 h-[500px] flex flex-col shadow-xl border-[#e8edf3] bg-white">
          {/* Header */}
          <div className="flex-shrink-0 p-4 border-b border-[#e8edf3] bg-[#f8f9fa]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-8 h-8 rounded-full bg-[#4a90d9]/10 flex items-center justify-center">
                    <Bot className="text-[#4a90d9]" size={20} />
                  </div>
                  <span className="absolute -bottom-1 -right-1 w-2.5 h-2.5 bg-[#27ae60] rounded-full animate-pulse border-2 border-white"></span>
                </div>
                <div>
                  <h3 className="font-semibold text-[#2c3e50]">Restaurant Bot</h3>
                  <p className="text-xs text-[#7f8c9b]">Online • Ask me anything!</p>
                </div>
              </div>
              <Badge className="bg-[#e8f5e9] text-[#27ae60] border-[#c8e6c9]">
                <span className="w-1.5 h-1.5 bg-[#27ae60] rounded-full inline-block mr-1.5 animate-pulse"></span>
                Live
              </Badge>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-lg p-3 ${
                    message.sender === "user"
                      ? "bg-[#4a90d9] text-white"
                      : "bg-[#f8f9fa] text-[#2c3e50] border border-[#e8edf3]"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    {message.sender === "bot" ? (
                      <Bot size={14} className="text-[#4a90d9]" />
                    ) : (
                      <User size={14} className="text-white" />
                    )}
                    <span className="text-xs opacity-70">
                      {message.sender === "bot" ? "Bot" : "You"}
                    </span>
                  </div>
                  <p className="text-sm">{message.text}</p>
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-[#f8f9fa] text-[#2c3e50] border border-[#e8edf3] rounded-lg p-3">
                  <div className="flex gap-1">
                    <span className="w-2 h-2 bg-[#4a90d9] rounded-full animate-bounce"></span>
                    <span className="w-2 h-2 bg-[#4a90d9] rounded-full animate-bounce delay-100"></span>
                    <span className="w-2 h-2 bg-[#4a90d9] rounded-full animate-bounce delay-200"></span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="flex-shrink-0 p-4 border-t border-[#e8edf3] bg-[#fafbfc]">
            <div className="flex gap-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
                placeholder="Ask about menu, prices, hours..."
                className="bg-white border-[#e8edf3] text-[#2c3e50] placeholder:text-[#bdc3c7] focus:border-[#4a90d9] transition-colors"
              />
              <Button
                onClick={handleSend}
                className="bg-[#4a90d9] hover:bg-[#357abd] text-white transition-colors"
              >
                <Send size={18} />
              </Button>
            </div>
            <p className="text-xs text-[#bdc3c7] mt-2 text-center">
              Try: "menu", "prices", "hours", "delivery", or "combos"
            </p>
          </div>
        </Card>
      )}
    </>
  );
}