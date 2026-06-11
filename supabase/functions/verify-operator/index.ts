import { serve } from "std/http/server.ts";
import { getCorsHeaders } from "../_shared/cors.ts";

const OPERATOR_MAPPING: Record<string, string> = {
  "0300": "Jazz",
  "0301": "Jazz",
  "0302": "Jazz",
  "0303": "Jazz",
  "0304": "Jazz",
  "0321": "Jazz",
  "0322": "Jazz",
  "0323": "Jazz",
  "0324": "Jazz",
  "0333": "Jazz",
  "0334": "Jazz",
  "0345": "Jazz",
  "0346": "Jazz",
  "0347": "Jazz",
  "0310": "Jazz",
  "0311": "Jazz",
  "0312": "Jazz",
  "0313": "Jazz",
  "0314": "Jazz",
  "0315": "Zong",
  "0316": "Zong",
  "0317": "Zong",
  "0318": "Zong",
  "0319": "Zong",
  "0340": "Zong",
  "0341": "Zong",
  "0342": "Zong",
  "0343": "Zong",
  "0344": "Zong",
  "0348": "Zong",
  "0349": "Zong",
  "0305": "Telenor",
  "0306": "Telenor",
  "0307": "Telenor",
  "0308": "Telenor",
  "0309": "Telenor",
  "0325": "Telenor",
  "0326": "Telenor",
  "0327": "Telenor",
  "0328": "Telenor",
  "0329": "Telenor",
  "0335": "Telenor",
  "0336": "Telenor",
  "0337": "Telenor",
  "0338": "Telenor",
  "0339": "Telenor",
  "0331": "Telenor",
  "0332": "Telenor",
  "0330": "Ufone",
};

function normalizePhoneNumber(phone: string): string | null {
  const cleaned = phone.replace(/[\s()-]/g, "");
  const match = cleaned.match(/^(?:\+92|92|0)?(3[0-9]{9})$/);
  if (!match) return null;
  return `92${match[1]}`;
}

function getOperatorFromNumber(normalized: string): string | null {
  const national = `0${normalized.slice(2)}`;
  const prefix = national.slice(0, 4);
  return OPERATOR_MAPPING[prefix] ?? null;
}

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
          error: "Phone number and operator are required",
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

    const normalized = normalizePhoneNumber(String(phone));
    if (!normalized) {
      return new Response(
        JSON.stringify({ valid: false, error: "Invalid phone number format" }),
        {
          status: 400,
          headers: {
            ...Object.fromEntries(corsHeaders),
            "Content-Type": "application/json",
          },
        },
      );
    }

    const detected = getOperatorFromNumber(normalized);
    const valid = detected === operator;

    return new Response(JSON.stringify({ valid }), {
      headers: {
        ...Object.fromEntries(corsHeaders),
        "Content-Type": "application/json",
      },
    });
  } catch {
    return new Response(
      JSON.stringify({ valid: false, error: "Unable to verify operator" }),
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
