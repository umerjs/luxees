import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

interface SearchRequest {
  query: string;
  mode?: "suggestions" | "semantic" | "recommendations";
  limit?: number;
  sessionId?: string;
}

interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  category: string;
  image_url: string | null;
  stock: number;
  sale_price: number | null;
}

Deno.serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { query, mode = "suggestions", limit = 6, sessionId }: SearchRequest = await req.json();

    if (!query || typeof query !== "string") {
      return new Response(
        JSON.stringify({ error: "Query is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    // Always fetch text-based results as fallback
    const { data: textResults, error: textError } = await supabase
      .from("products")
      .select("id, name, description, price, category, image_url, stock, sale_price")
      .or(`name.ilike.%${query}%,description.ilike.%${query}%,category.ilike.%${query}%`)
      .limit(limit);

    if (textError) {
      console.error("[ai-search] Text search error:", textError);
    }

    const fallbackProducts = (textResults || []) as Product[];

    // If no Lovable API key, return text results
    if (!LOVABLE_API_KEY) {
      console.log("[ai-search] No LOVABLE_API_KEY, returning text-based results");
      return new Response(
        JSON.stringify({
          results: fallbackProducts.map(p => ({
            ...p,
            matchReason: "Matches your search term",
            relevanceScore: 0.8,
          })),
          mode: "text",
          aiEnabled: false,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Fetch all products for AI context
    const { data: allProducts, error: allError } = await supabase
      .from("products")
      .select("id, name, description, price, category, image_url, stock, sale_price")
      .gt("stock", 0)
      .limit(100);

    if (allError) {
      console.error("[ai-search] Fetch all products error:", allError);
      return new Response(
        JSON.stringify({
          results: fallbackProducts.map(p => ({
            ...p,
            matchReason: "Matches your search term",
            relevanceScore: 0.8,
          })),
          mode: "text",
          aiEnabled: false,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const productCatalog = (allProducts || []) as Product[];

    // Build AI prompt based on mode
    let systemPrompt = "";
    let userPrompt = "";

    switch (mode) {
      case "semantic":
        systemPrompt = `You are an expert fashion search assistant for a luxury clothing store called LUXE. 
Your job is to understand natural language queries and match them to products.
You must return a JSON object with a "results" array containing product IDs and match reasons.

Product Catalog:
${JSON.stringify(productCatalog.map(p => ({ id: p.id, name: p.name, category: p.category, description: p.description, price: p.price })), null, 2)}`;

        userPrompt = `User is searching for: "${query}"

Analyze the intent and return the most relevant products. Consider:
- Direct product matches
- Style/occasion matches (e.g., "evening outfit" → formal dresses, blazers)
- Seasonal relevance
- Complementary items

Return JSON format:
{
  "results": [
    { "id": "product-id", "matchReason": "Why this matches their search", "relevanceScore": 0.95 }
  ],
  "intent": "Brief summary of what user is looking for"
}

Return up to ${limit} results, ordered by relevance.`;
        break;

      case "recommendations":
        systemPrompt = `You are a personal shopping assistant for LUXE luxury fashion store.
Based on a product or style preference, suggest complementary items.

Product Catalog:
${JSON.stringify(productCatalog.map(p => ({ id: p.id, name: p.name, category: p.category, price: p.price })), null, 2)}`;

        userPrompt = `User likes or is viewing: "${query}"

Suggest complementary products that would:
- Complete an outfit
- Match the style aesthetic
- Offer variety in price points

Return JSON format:
{
  "results": [
    { "id": "product-id", "matchReason": "Pairs well because...", "relevanceScore": 0.9 }
  ]
}

Return up to ${limit} recommendations.`;
        break;

      case "suggestions":
      default:
        systemPrompt = `You are a quick search assistant for LUXE fashion store.
Match user queries to products quickly and accurately.

Product Catalog:
${JSON.stringify(productCatalog.map(p => ({ id: p.id, name: p.name, category: p.category })), null, 2)}`;

        userPrompt = `Quick search: "${query}"

Return the most relevant product matches as JSON:
{
  "results": [
    { "id": "product-id", "matchReason": "Brief reason", "relevanceScore": 0.9 }
  ]
}

Return up to ${limit} results.`;
        break;
    }

    // Call Lovable AI
    const aiResponse = await fetch("https://ai.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${LOVABLE_API_KEY}`,
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.3,
        max_tokens: 1500,
        response_format: { type: "json_object" },
      }),
    });

    if (!aiResponse.ok) {
      console.error("[ai-search] AI API error:", await aiResponse.text());
      // Return fallback results
      return new Response(
        JSON.stringify({
          results: fallbackProducts.map(p => ({
            ...p,
            matchReason: "Matches your search term",
            relevanceScore: 0.8,
          })),
          mode: "text",
          aiEnabled: false,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const aiData = await aiResponse.json();
    const aiContent = aiData.choices?.[0]?.message?.content;

    if (!aiContent) {
      console.error("[ai-search] No AI content returned");
      return new Response(
        JSON.stringify({
          results: fallbackProducts.map(p => ({
            ...p,
            matchReason: "Matches your search term",
            relevanceScore: 0.8,
          })),
          mode: "text",
          aiEnabled: false,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse AI response
    let parsedAI;
    try {
      parsedAI = JSON.parse(aiContent);
    } catch (e) {
      console.error("[ai-search] Failed to parse AI response:", e);
      return new Response(
        JSON.stringify({
          results: fallbackProducts.map(p => ({
            ...p,
            matchReason: "Matches your search term",
            relevanceScore: 0.8,
          })),
          mode: "text",
          aiEnabled: false,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Map AI results to full product data
    const aiResults = (parsedAI.results || []).map((r: { id: string; matchReason: string; relevanceScore: number }) => {
      const product = productCatalog.find(p => p.id === r.id);
      if (!product) return null;
      return {
        ...product,
        matchReason: r.matchReason,
        relevanceScore: r.relevanceScore,
      };
    }).filter(Boolean);

    // If AI returned no results, use fallback
    if (aiResults.length === 0) {
      return new Response(
        JSON.stringify({
          results: fallbackProducts.map(p => ({
            ...p,
            matchReason: "Matches your search term",
            relevanceScore: 0.8,
          })),
          mode: "text",
          aiEnabled: true,
          intent: parsedAI.intent || null,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({
        results: aiResults,
        mode,
        aiEnabled: true,
        intent: parsedAI.intent || null,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("[ai-search] Error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
