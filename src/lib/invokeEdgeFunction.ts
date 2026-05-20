import { supabase } from "@/integrations/supabase/client";
import {
  getFunctionAuthHeaders,
  getFunctionAuthHeadersFromClient,
} from "@/lib/authSecurity";
import type { Session } from "@supabase/supabase-js";

type InvokeOptions = {
  body?: Record<string, unknown>;
  /** Pass when calling immediately after sign-in before client session is hydrated. */
  session?: Session | null;
};

export type EdgeFunctionResult<T = Record<string, unknown>> = {
  data: T | null;
  errorMessage: string | null;
  statusCode?: number;
};

/**
 * Invokes a Supabase edge function and normalizes success/error payloads.
 * Supabase sets `error` on non-2xx responses but still returns JSON in `data`.
 */
export async function invokeEdgeFunction<T = Record<string, unknown>>(
  functionName: string,
  options: InvokeOptions = {},
): Promise<EdgeFunctionResult<T>> {
  const headers = options.session
    ? getFunctionAuthHeaders(options.session)
    : await getFunctionAuthHeadersFromClient();

  const { data, error } = await supabase.functions.invoke(functionName, {
    body: options.body,
    headers,
  });

  const payload = (data ?? null) as T | null;

  if (error) {
    const fromPayload =
      payload && typeof payload === "object" && "error" in payload
        ? String((payload as { error?: unknown }).error)
        : null;
    return {
      data: payload,
      errorMessage: fromPayload || error.message || "Request failed",
      statusCode: error.context?.status,
    };
  }

  if (
    payload &&
    typeof payload === "object" &&
    "success" in payload &&
    (payload as { success?: boolean }).success === false
  ) {
    const err =
      "error" in payload
        ? String((payload as { error?: unknown }).error)
        : "Request failed";
    return { data: payload, errorMessage: err };
  }

  return { data: payload, errorMessage: null };
}
