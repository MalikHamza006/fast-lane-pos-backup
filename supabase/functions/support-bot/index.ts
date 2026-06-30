import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { ticketId, customerMessage } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY not configured");
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get ticket context
    const { data: ticket } = await supabase
      .from("support_tickets")
      .select("*, support_messages(*)")
      .eq("id", ticketId)
      .single();

    // Build conversation history
    const conversationHistory = ticket?.support_messages?.map((msg: any) => ({
      role: msg.sender_type === "customer" ? "user" : "assistant",
      content: msg.message,
    })) || [];

    // Add new customer message
    conversationHistory.push({
      role: "user",
      content: customerMessage,
    });

    // Call Lovable AI
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You are a helpful restaurant support agent for FastBite POS. 
            Help customers with:
            - Order status inquiries
            - Menu questions
            - Reservation issues
            - General restaurant information
            
            Be polite, concise, and helpful. If you need human assistance, say "Let me connect you with a human agent."
            
            Current ticket info:
            - Subject: ${ticket?.subject}
            - Priority: ${ticket?.priority}
            - Status: ${ticket?.status}`,
          },
          ...conversationHistory,
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI API Error:", response.status, errorText);
      
      if (response.status === 429) {
        throw new Error("Rate limit exceeded. Please try again later.");
      }
      if (response.status === 402) {
        throw new Error("AI credits exhausted. Please add credits to continue.");
      }
      throw new Error(`AI API error: ${response.status}`);
    }

    const data = await response.json();
    const aiResponse = data.choices[0].message.content;

    // Save AI response to database
    await supabase.from("support_messages").insert({
      ticket_id: ticketId,
      sender_type: "agent",
      sender_id: null, // AI has no user ID
      message: aiResponse,
      is_internal: false,
    });

    // Update ticket status
    await supabase
      .from("support_tickets")
      .update({ 
        status: "in_progress",
        updated_at: new Date().toISOString() 
      })
      .eq("id", ticketId);

    console.log("Support bot response generated:", aiResponse.substring(0, 100));

    return new Response(
      JSON.stringify({ 
        success: true, 
        response: aiResponse 
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Support bot error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
