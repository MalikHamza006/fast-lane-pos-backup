import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Bell, BellOff } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export function PushNotifications() {
  const { toast } = useToast();
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [isSupported, setIsSupported] = useState(false);

  useEffect(() => {
    setIsSupported("Notification" in window && "serviceWorker" in navigator);
    if ("Notification" in window) {
      setPermission(Notification.permission);
    }
  }, []);

  const requestPermission = async () => {
    if (!isSupported) {
      toast({
        title: "Not Supported",
        description: "Push notifications are not supported in your browser",
        variant: "destructive",
      });
      return;
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result);

      if (result === "granted") {
        toast({
          title: "Notifications Enabled",
          description: "You will now receive notifications about orders and updates",
        });

        // Send test notification
        new Notification("Restaurant POS", {
          body: "Notifications are now enabled!",
          icon: "/icon-192.png",
          badge: "/icon-192.png",
        });
      } else {
        toast({
          title: "Permission Denied",
          description: "You won't receive push notifications",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error requesting notification permission:", error);
      toast({
        title: "Error",
        description: "Failed to enable notifications",
        variant: "destructive",
      });
    }
  };

  if (!isSupported) {
    return null;
  }

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {permission === "granted" ? (
            <Bell className="h-5 w-5 text-primary" />
          ) : (
            <BellOff className="h-5 w-5 text-muted-foreground" />
          )}
          <div>
            <h3 className="font-semibold">Push Notifications</h3>
            <p className="text-sm text-muted-foreground">
              {permission === "granted"
                ? "Enabled - You'll receive notifications"
                : permission === "denied"
                ? "Blocked - Enable in browser settings"
                : "Get notified about orders and updates"}
            </p>
          </div>
        </div>
        {permission !== "granted" && permission !== "denied" && (
          <Button onClick={requestPermission}>Enable</Button>
        )}
      </div>
    </Card>
  );
}
