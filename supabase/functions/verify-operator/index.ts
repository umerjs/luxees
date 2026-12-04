import { serve } from "std/http/server.ts";
import { getCorsHeaders } from "../_shared/cors.ts";
import { normalizePhone, detectOperator } from "../_shared/phone.ts";

serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "*";
  const corsHeaders = new Headers(getCorsHeaders(origin));

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: {
        ...Object.fromEntries(corsHeaders),
        "Content-Type": "application/json",
      },
    });
  }

  try {
    const { phone, operator } = await req.json();

    if (!phone || !operator) {
      return new Response(
        JSON.stringify({
          valid: false,
          detected: null,
          error: "Phone and operator are required",
        }),
        {
          status: 400,
          headers: {
            ...Object.fromEntries(corsHeaders),
            "Content-Type": "application/json",
          },
        },
      );
    }

    const normalized = normalizePhone(String(phone));
    if (!normalized) {
      return new Response(
        JSON.stringify({
          valid: false,
          detected: null,
          error: "Invalid phone number format",
        }),
        {
          status: 400,
          headers: {
            ...Object.fromEntries(corsHeaders),
            "Content-Type": "application/json",
          },
        },
      );
    }

    const detected = detectOperator(normalized);
    const valid = detected === operator;

    return new Response(JSON.stringify({ valid, detected }), {
      headers: {
        ...Object.fromEntries(corsHeaders),
        "Content-Type": "application/json",
      },
    });
  } catch {
    return new Response(
      JSON.stringify({
        valid: false,
        detected: null,
        error: "Unable to verify operator",
      }),
      {
        status: 500,
        headers: {
          ...Object.fromEntries(corsHeaders),
          "Content-Type": "application/json",
        },
      },
    );
  }
});
