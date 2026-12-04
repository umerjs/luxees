import { NextResponse } from "next/server";
import {
  submitReturnRequest,
  type ReturnRequestInput,
} from "../../../../lib/returns/server";
import {
  checkApiRateLimit,
  RATE_LIMIT_TIERS,
  rateLimitExceededResponse,
} from "../../../../lib/rate-limit/limiter";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const rate = await checkApiRateLimit(
    request,
    "api:returns:submit",
    RATE_LIMIT_TIERS.PUBLIC_STRICT,
  );
  if (!rate.allowed) return rateLimitExceededResponse(rate);

  let body: Partial<ReturnRequestInput>;
  try {
    body = (await request.json()) as Partial<ReturnRequestInput>;
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  if (
    !body.orderNumber?.trim() ||
    !body.email?.trim() ||
    !body.reason?.trim() ||
    !Array.isArray(body.items) ||
    body.items.length === 0
  ) {
    return NextResponse.json(
      { error: "Order number, email, reason and items are required." },
      { status: 400 },
    );
  }

  try {
    const created = await submitReturnRequest({
      orderNumber: body.orderNumber,
      email: body.email,
      reason: body.reason,
      description: body.description,
      items: body.items,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to submit the return.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
