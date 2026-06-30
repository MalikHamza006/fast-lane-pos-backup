import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Mic, MicOff, Volume2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

// Extend Window interface for Web Speech API
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

interface VoiceOrderingProps {
  onItemDetected: (itemName: string, quantity: number) => void;
}

export function VoiceOrdering({ onItemDetected }: VoiceOrderingProps) {
  const { toast } = useToast();
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [recognition, setRecognition] = useState<any | null>(null);

  useEffect(() => {
    if ("webkitSpeechRecognition" in window || "SpeechRecognition" in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognitionInstance = new SpeechRecognition();
      recognitionInstance.continuous = true;
      recognitionInstance.interimResults = true;
      recognitionInstance.lang = "en-US";

      recognitionInstance.onresult = (event) => {
        let finalTranscript = "";
        let interimTranscript = "";

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }

        setTranscript(interimTranscript || finalTranscript);

        if (finalTranscript) {
          processVoiceCommand(finalTranscript);
        }
      };

      recognitionInstance.onerror = (event) => {
        console.error("Speech recognition error:", event.error);
        toast({
          title: "Voice recognition error",
          description: "Please try again",
          variant: "destructive",
        });
        setIsListening(false);
      };

      recognitionInstance.onend = () => {
        setIsListening(false);
      };

      setRecognition(recognitionInstance);
    } else {
      toast({
        title: "Voice ordering not supported",
        description: "Your browser doesn't support voice recognition",
        variant: "destructive",
      });
    }
  }, []);

  const processVoiceCommand = (text: string) => {
    const lowerText = text.toLowerCase();
    
    // Extract quantity and item name
    const quantityMatch = lowerText.match(/(\d+|one|two|three|four|five|six|seven|eight|nine|ten)/);
    const quantity = quantityMatch ? convertWordToNumber(quantityMatch[1]) : 1;

    // Remove quantity from text to get item name
    const itemName = lowerText
      .replace(/(\d+|one|two|three|four|five|six|seven|eight|nine|ten)/, "")
      .trim();

    if (itemName) {
      onItemDetected(itemName, quantity);
      speak(`Adding ${quantity} ${itemName} to order`);
    }
  };

  const convertWordToNumber = (word: string): number => {
    const numbers: { [key: string]: number } = {
      one: 1, two: 2, three: 3, four: 4, five: 5,
      six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    };
    return numbers[word] || parseInt(word) || 1;
  };

  const speak = (text: string) => {
    if ("speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      window.speechSynthesis.speak(utterance);
    }
  };

  const toggleListening = () => {
    if (!recognition) return;

    if (isListening) {
      recognition.stop();
      setIsListening(false);
    } else {
      recognition.start();
      setIsListening(true);
      speak("Listening for order");
    }
  };

  return (
    <Card className="p-4">
      <div className="flex items-center gap-4">
        <Button
          onClick={toggleListening}
          variant={isListening ? "destructive" : "default"}
          size="lg"
        >
          {isListening ? <MicOff className="mr-2 h-5 w-5" /> : <Mic className="mr-2 h-5 w-5" />}
          {isListening ? "Stop Listening" : "Start Voice Order"}
        </Button>
        
        {isListening && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Volume2 className="h-4 w-4 animate-pulse" />
            <span>Listening...</span>
          </div>
        )}
      </div>
      
      {transcript && (
        <div className="mt-4 p-3 bg-muted rounded-md">
          <p className="text-sm font-medium">Heard: {transcript}</p>
        </div>
      )}
    </Card>
  );
}
