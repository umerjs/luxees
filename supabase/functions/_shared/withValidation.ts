import { getCorsHeaders } from "./cors.ts";
import { z } from "zod";

export interface ValidationConfig<T> {
    allowedMethods?: string[];
    // @ts-expect-error: Deno LSP namespace glitch
    schema?: z.ZodSchema<T> | any;
    requireAuth?: boolean;
}

export function withValidation<T>(
    config: ValidationConfig<T>,
    handler: (req: Request, validatedData: T | null, corsHeaders: Headers) => Promise<Response>
): (req: Request) => Promise<Response> {
    return async (req: Request): Promise<Response> => {
        const origin = req.headers.get("origin") || "*";
        const corsHeaders = new Headers(getCorsHeaders(origin));

        // 1. Handle CORS Preflight automatically
        if (req.method === "OPTIONS") {
            return new Response(null, { headers: corsHeaders });
        }

        try {
            // 2. HTTP Method Validation
            const allowedMethods = config.allowedMethods || ["POST"];
            if (!allowedMethods.includes(req.method)) {
                return new Response(JSON.stringify({ error: `Method ${req.method} not allowed` }), {
                    status: 405,
                    headers: { ...Object.fromEntries(corsHeaders), "Content-Type": "application/json" },
                });
            }

            // 3. Schema Validation (if provided and method is POST/PUT/PATCH)
            let validatedData: T | null = null;
            if (config.schema && ["POST", "PUT", "PATCH"].includes(req.method)) {
                try {
                    const body = await req.json();
                    const result = config.schema.safeParse(body);

                    if (!result.success) {
                        const errors = result.error.errors.map((e: any) => `${e.path.join('.')}: ${e.message}`).join(', ');
                        return new Response(JSON.stringify({ error: "Validation failed", details: errors }), {
                            status: 400,
                            headers: { ...Object.fromEntries(corsHeaders), "Content-Type": "application/json" },
                        });
                    }
                    validatedData = result.data;
                } catch (e) {
                    return new Response(JSON.stringify({ error: "Invalid JSON payload" }), {
                        status: 400,
                        headers: { ...Object.fromEntries(corsHeaders), "Content-Type": "application/json" },
                    });
                }
            }

            // 4. Require Auth Validation (Basic check, actual verification happens in function)
            if (config.requireAuth) {
                const authHeader = req.headers.get("Authorization");
                if (!authHeader || !authHeader.startsWith("Bearer ")) {
                    return new Response(JSON.stringify({ error: "Unauthorized: Missing valid Authorization header" }), {
                        status: 401,
                        headers: { ...Object.fromEntries(corsHeaders), "Content-Type": "application/json" },
                    });
                }
            }

            // 5. Execute the actual handler safely
            return await handler(req, validatedData, corsHeaders);

        } catch (error) {
            console.error(`[Edge Function Error]:`, error);
            return new Response(JSON.stringify({ error: "Internal Server Error" }), {
                status: 500,
                headers: { ...Object.fromEntries(corsHeaders), "Content-Type": "application/json" },
            });
        }
    };
}
