import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export const useSupportNotifications = (userId?: string) => {
  const { toast } = useToast();

  useEffect(() => {
    if (!userId) return;

    // Subscribe to new high-priority tickets
    const ticketChannel = supabase
      .channel("support-tickets-channel")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "support_tickets",
          filter: `priority=in.(high,urgent)`,
        },
        (payload) => {
          const ticket = payload.new as any;
          
          toast({
            title: "🚨 Urgent Ticket Created",
            description: `${ticket.subject} - Priority: ${ticket.priority}`,
            duration: 10000,
          });

          // Play notification sound
          const audio = new Audio("/notification.mp3");
          audio.play().catch((e) => console.log("Audio play failed:", e));
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "support_tickets",
        },
        (payload) => {
          const ticket = payload.new as any;
          
          if (ticket.assigned_agent_id === userId && ticket.status === "open") {
            toast({
              title: "Ticket Assigned",
              description: `New ticket assigned: ${ticket.subject}`,
            });
          }
        }
      )
      .subscribe();

    // Subscribe to new messages
    const messageChannel = supabase
      .channel("support-messages-channel")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "support_messages",
          filter: `sender_type=eq.customer`,
        },
        (payload) => {
          toast({
            title: "New Customer Message",
            description: "A customer has replied to a support ticket",
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(ticketChannel);
      supabase.removeChannel(messageChannel);
    };
  }, [userId, toast]);
};
