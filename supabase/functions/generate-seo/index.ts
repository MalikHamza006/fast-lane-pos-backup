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
    const { menuItemId } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY not configured");
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get menu item details
    const { data: menuItem } = await supabase
      .from("menu_items")
      .select("*, categories(name)")
      .eq("id", menuItemId)
      .single();

    if (!menuItem) {
      throw new Error("Menu item not found");
    }

    // Call Lovable AI to generate SEO content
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
            content: `You are an SEO expert for a restaurant. Generate compelling, keyword-rich descriptions for menu items that will rank well in search engines and entice customers.
            
            Include:
            - Mouth-watering description (50-80 words)
            - 5-7 relevant keywords
            - Meta title (under 60 characters)
            - Meta description (under 155 characters)
            
            Format as JSON:
            {
              "description": "...",
              "keywords": ["keyword1", "keyword2", ...],
              "metaTitle": "...",
              "metaDescription": "..."
            }`,
          },
          {
            role: "user",
            content: `Generate SEO content for this menu item:
            Name: ${menuItem.name}
            Category: ${menuItem.categories?.name}
            Price: Rs. ${menuItem.base_price}
            
            Make it appetizing and SEO-optimized for local search.`,
          },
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
    
    // Parse JSON from AI response
    const seoContent = JSON.parse(aiResponse);

    console.log("SEO content generated for:", menuItem.name);

    return new Response(
      JSON.stringify({ 
        success: true, 
        ...seoContent 
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("SEO generation error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
