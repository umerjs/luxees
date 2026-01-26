import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";
import { getCorsHeaders } from '../_shared/cors.ts';
import {
  checkCombinedRateLimit,
  rateLimitExceededResponse,
  RATE_LIMITS
} from "../_shared/rateLimit.ts";

// Validation schema with strict input limits
const SearchRequestSchema = z.object({
  query: z.string().trim().min(1, "Query is required").max(200, "Query too long"),
  action: z.enum(["suggestions", "semantic", "recommendations"]).default("suggestions"),
  limit: z.number().min(1).max(20).default(6),
});

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Rate limit check using Redis-based rate limiter
    const rateLimitResult = await checkCombinedRateLimit(req, 'ai-search', RATE_LIMITS.AI_SEARCH);
    if (!rateLimitResult.allowed) {
      return rateLimitExceededResponse(rateLimitResult, corsHeaders);
    }

    const body = await req.json();
    const validatedData = SearchRequestSchema.parse(body);
    const { query, action, limit } = validatedData;

    // Use anon key for products (public data)
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    );

    // Fetch products for context with optimized selection
    const { data: products, error: productsError } = await supabase
      .from("products")
      .select("id, name, category, price, sale_price, description, image_url, is_featured, is_new_arrival")
      .gt("stock", 0)
      .limit(100);

    if (productsError) {
      console.error("Products fetch error:", productsError);
      throw new Error("Unable to fetch products");
    }
    
    if (!products || products.length === 0) {
      return new Response(
        JSON.stringify({ 
          success: true, 
          data: action === "suggestions" ? [] : { matches: [], suggestions: [] },
          originalQuery: query 
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      console.error("LOVABLE_API_KEY not configured");
      // Fallback to enhanced text search when AI is unavailable
      const searchLower = query.toLowerCase();
      const matchedProducts = products
        .filter(p => 
          p.name.toLowerCase().includes(searchLower) || 
          p.category.toLowerCase().includes(searchLower) ||
          (p.description && p.description.toLowerCase().includes(searchLower))
        )
        .slice(0, limit);
      
      return new Response(
        JSON.stringify({
          success: true,
          data: action === "suggestions" 
            ? matchedProducts.map(p => ({
                id: p.id,
                name: p.name,
                category: p.category,
                price: p.price,
                sale_price: p.sale_price,
                image_url: p.image_url,
                matchReason: "Text match"
              }))
            : { 
                matches: matchedProducts.map(p => ({
                  id: p.id,
                  name: p.name,
                  category: p.category,
                  price: p.price,
                  sale_price: p.sale_price,
                  image_url: p.image_url,
                  matchScore: 75,
                  matchReason: "Keyword match"
                })),
                suggestions: [],
                didYouMean: null 
              },
          originalQuery: query,
          fallback: true
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Prepare product catalog for AI (compact format)
    const productCatalog = products.map(p => ({
      id: p.id,
      name: p.name,
      category: p.category,
      price: p.sale_price || p.price,
      description: p.description?.slice(0, 100) || "",
      featured: p.is_featured,
      newArrival: p.is_new_arrival
    }));

    let systemPrompt = "";
    let userPrompt = "";
    let toolConfig: any = null;

    if (action === "suggestions") {
      // Quick AI-powered search suggestions as user types
      systemPrompt = `You are a smart e-commerce search assistant for a luxury fashion store. 
Given a partial search query, suggest relevant products from the catalog.
Consider:
- Exact and partial name matches
- Category matches
- Semantic similarity (e.g., "dress" matches "gown", "outfit")
- Common misspellings and variations
- Related items the user might be looking for`;

      userPrompt = `User is typing: "${query}"

Product catalog:
${JSON.stringify(productCatalog, null, 0)}

Return the ${limit} most relevant product IDs with match reasons.`;

      toolConfig = {
        tools: [{
          type: "function",
          function: {
            name: "return_suggestions",
            description: "Return product suggestions matching the search query",
            parameters: {
              type: "object",
              properties: {
                suggestions: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      productId: { type: "string", description: "Product UUID" },
                      matchReason: { type: "string", description: "Brief reason why this matches (max 20 words)" },
                      relevanceScore: { type: "number", description: "Score from 0-100" }
                    },
                    required: ["productId", "matchReason", "relevanceScore"]
                  }
                }
              },
              required: ["suggestions"]
            }
          }
        }],
        tool_choice: { type: "function", function: { name: "return_suggestions" } }
      };

    } else if (action === "semantic") {
      // Full semantic search with understanding intent
      systemPrompt = `You are an intelligent product search engine for a luxury fashion e-commerce store.
Your job is to understand what the user is really looking for, even if their query is vague or uses different terminology.

Consider:
- User intent (looking for gifts, specific occasion, style preference)
- Semantic meaning beyond keywords
- Related products they might like
- Alternative search terms they could try`;

      userPrompt = `Search query: "${query}"

Product catalog:
${JSON.stringify(productCatalog, null, 0)}

Analyze the query and return:
1. Best matching products (up to ${limit})
2. Alternative search suggestions
3. Spelling correction if needed`;

      toolConfig = {
        tools: [{
          type: "function",
          function: {
            name: "return_search_results",
            description: "Return semantic search results with matched products and suggestions",
            parameters: {
              type: "object",
              properties: {
                matches: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      productId: { type: "string" },
                      matchScore: { type: "number", description: "Relevance score 0-100" },
                      matchReason: { type: "string", description: "Why this product matches" }
                    },
                    required: ["productId", "matchScore", "matchReason"]
                  }
                },
                suggestions: {
                  type: "array",
                  items: { type: "string" },
                  description: "Alternative search terms the user might try"
                },
                didYouMean: {
                  type: "string",
                  description: "Spelling correction if the query has typos, or null"
                }
              },
              required: ["matches", "suggestions"]
            }
          }
        }],
        tool_choice: { type: "function", function: { name: "return_search_results" } }
      };

    } else if (action === "recommendations") {
      // AI-powered product recommendations
      systemPrompt = `You are a personal shopping assistant for a luxury fashion store.
Based on the user's search, recommend products they would love.
Consider style coherence, complementary items, and trending products.`;

      userPrompt = `User searched for: "${query}"

Product catalog:
${JSON.stringify(productCatalog, null, 0)}

Recommend ${limit} products that best match their interest, including:
1. Direct matches
2. Complementary items
3. Similar style alternatives`;

      toolConfig = {
        tools: [{
          type: "function",
          function: {
            name: "return_recommendations",
            description: "Return personalized product recommendations",
            parameters: {
              type: "object",
              properties: {
                recommendations: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      productId: { type: "string" },
                      reason: { type: "string", description: "Why this is recommended" },
                      type: { type: "string", enum: ["direct_match", "complementary", "similar_style"] }
                    },
                    required: ["productId", "reason", "type"]
                  }
                }
              },
              required: ["recommendations"]
            }
          }
        }],
        tool_choice: { type: "function", function: { name: "return_recommendations" } }
      };
    }

    // Call Lovable AI Gateway
    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.2,
        ...toolConfig,
      }),
    });

    if (!aiResponse.ok) {
      if (aiResponse.status === 429) {
        return new Response(
          JSON.stringify({ error: "AI service is busy. Please try again shortly." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (aiResponse.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI service quota exceeded. Please try again later." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      console.error(`AI gateway error: ${aiResponse.status}`);
      throw new Error(`AI gateway error: ${aiResponse.status}`);
    }

    const aiResult = await aiResponse.json();
    
    // Parse tool call response
    const toolCall = aiResult.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall?.function?.arguments) {
      console.error("No tool call in AI response:", aiResult);
      throw new Error("Invalid AI response format");
    }

    let parsedResult;
    try {
      parsedResult = JSON.parse(toolCall.function.arguments);
    } catch (e) {
      console.error("Failed to parse AI tool response:", toolCall.function.arguments);
      throw new Error("Invalid AI response format");
    }

    // Enrich results with full product data
    const productMap = new Map(products.map(p => [p.id, p]));
    
    let enrichedData: any;
    
    if (action === "suggestions") {
      enrichedData = (parsedResult.suggestions || [])
        .filter((s: any) => productMap.has(s.productId))
        .map((s: any) => {
          const product = productMap.get(s.productId)!;
          return {
            id: product.id,
            name: product.name,
            category: product.category,
            price: product.price,
            sale_price: product.sale_price,
            image_url: product.image_url,
            matchReason: s.matchReason,
            relevanceScore: s.relevanceScore
          };
        });
    } else if (action === "semantic") {
      enrichedData = {
        matches: (parsedResult.matches || [])
          .filter((m: any) => productMap.has(m.productId))
          .map((m: any) => {
            const product = productMap.get(m.productId)!;
            return {
              id: product.id,
              name: product.name,
              category: product.category,
              price: product.price,
              sale_price: product.sale_price,
              image_url: product.image_url,
              matchScore: m.matchScore,
              matchReason: m.matchReason
            };
          }),
        suggestions: parsedResult.suggestions || [],
        didYouMean: parsedResult.didYouMean || null
      };
    } else {
      enrichedData = {
        recommendations: (parsedResult.recommendations || [])
          .filter((r: any) => productMap.has(r.productId))
          .map((r: any) => {
            const product = productMap.get(r.productId)!;
            return {
              id: product.id,
              name: product.name,
              category: product.category,
              price: product.price,
              sale_price: product.sale_price,
              image_url: product.image_url,
              reason: r.reason,
              type: r.type
            };
          })
      };
    }

    return new Response(
      JSON.stringify({
        success: true,
        data: enrichedData,
        originalQuery: query,
        aiPowered: true
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    const errorId = crypto.randomUUID();
    console.error(`[${errorId}] Error in ai-search:`, error);
    
    if (error instanceof z.ZodError) {
      return new Response(
        JSON.stringify({ error: "Invalid request data", details: error.errors }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    
    return new Response(
      JSON.stringify({ 
        error: "Unable to process search request",
        errorId 
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
