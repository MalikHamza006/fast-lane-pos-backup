import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { GoogleGenerativeAI } from "https://esm.sh/@google/generative-ai@0.2.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");

    if (!GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY not configured");
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Initialize Gemini AI
    const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    // Define topics
    const topics = ["technology", "business", "health", "lifestyle", "science", "entertainment"];

    // Pick random topic
    const topic = topics[Math.floor(Math.random() * topics.length)];

    // Generate blog post
    const prompt = `Generate a blog post about ${topic}. Provide a catchy title and detailed content (around 500 words). Format as JSON: { "title": "...", "content": "..." }`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // Parse JSON from AI response
    const blogData = JSON.parse(text);

    if (!blogData.title || !blogData.content) {
      throw new Error("Invalid response format from Gemini API");
    }

    // Store in blogs table
    const { data, error } = await supabase
      .from("blogs")
      .insert({
        title: blogData.title,
        content: blogData.content,
        topic: topic,
      })
      .select()
      .single();

    if (error) {
      throw error;
    }

    console.log("Blog post generated and stored:", blogData.title);

    return new Response(
      JSON.stringify({
        success: true,
        blog: data
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Blog generation error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});