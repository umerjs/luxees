import { getCorsHeaders } from "./cors.ts";
import { createLogger } from "./logger.ts";

const log = createLogger("with-validation");

type SafeParseResult<T> = {
  success: boolean;
  data?: T;
  error?: {
    issues?: Array<{
      path?: Array<string | number>;
      message?: string;
    }>;
  };
};

type SafeParseSchema<T> = {
  safeParse: (data: unknown) => SafeParseResult<T>;
};

export interface ValidationConfig<T = any> {
    allowedMethods?: string[];
    schema?: SafeParseSchema<T>;
    requireAuth?: boolean;
}

export function withValidation<T = any>(
  config: ValidationConfig<T>,
  handler: (
    req: Request,
    validatedData: T | null,
    corsHeaders: Headers,
  ) => Promise<Response>,
): (req: Request) => Promise<Response> {
  return async (req: Request): Promise<Response> => {
    const origin = req.headers.get("origin") || "*";
    const corsHeaders = new Headers(getCorsHeaders(origin));

    if (req.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    try {
      const allowedMethods = config.allowedMethods || ["POST"];
      if (!allowedMethods.includes(req.method)) {
        return new Response(
          JSON.stringify({ error: `Method ${req.method} not allowed` }),
          {
            status: 405,
            headers: {
              ...Object.fromEntries(corsHeaders),
              "Content-Type": "application/json",
            },
          },
        );
      }

      let validatedData: T | null = null;
      if (config.schema && ["POST", "PUT", "PATCH"].includes(req.method)) {
        try {
          const body = await req.json();
          const result = config.schema.safeParse(body);

          if (!result.success) {
            const errorList = result.error?.issues ?? [];
            const errors = errorList
              .map((e: any) => `${(e.path ?? []).join(".")}: ${e.message}`)
              .join(", ");
            return new Response(
              JSON.stringify({ error: "Validation failed", details: errors }),
              {
                status: 400,
                headers: {
                  ...Object.fromEntries(corsHeaders),
                  "Content-Type": "application/json",
                },
              },
            );
          }
          validatedData = (result.data ?? null) as T | null;
        } catch (e) {
          return new Response(
            JSON.stringify({ error: "Invalid JSON payload" }),
            {
              status: 400,
              headers: {
                ...Object.fromEntries(corsHeaders),
                "Content-Type": "application/json",
              },
            },
          );
        }
      }

      if (config.requireAuth) {
        const authHeader = req.headers.get("Authorization");
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
          return new Response(
            JSON.stringify({
              error: "Unauthorized: Missing valid Authorization header",
            }),
            {
              status: 401,
              headers: {
                ...Object.fromEntries(corsHeaders),
                "Content-Type": "application/json",
              },
            },
          );
        }
      }

      return await handler(req, validatedData, corsHeaders);
    } catch (error) {
      log.error("Edge Function Error", error);
      return new Response(JSON.stringify({ error: "Internal Server Error" }), {
        status: 500,
        headers: {
          ...Object.fromEntries(corsHeaders),
          "Content-Type": "application/json",
        },
      });
    }
  };
}
