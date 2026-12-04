import { NextResponse } from "next/server";
import { findReturnOrderByCredentials } from "../../../../../lib/returns/server";
import {
  checkApiRateLimit,
  RATE_LIMIT_TIERS,
  rateLimitExceededResponse,
} from "../../../../../lib/rate-limit/limiter";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const rate = await checkApiRateLimit(
    request,
    "api:returns:lookup",
    RATE_LIMIT_TIERS.PUBLIC_STRICT,
  );
  if (!rate.allowed) return rateLimitExceededResponse(rate);

  let body: { orderNumber?: string; email?: string };
  try {
    body = (await request.json()) as { orderNumber?: string; email?: string };
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const orderNumber = body.orderNumber?.trim();
  const email = body.email?.trim();

  if (!orderNumber || !email) {
    return NextResponse.json(
      { error: "Order number and email are required." },
      { status: 400 },
    );
  }

  try {
    const order = await findReturnOrderByCredentials(orderNumber, email);
    if (!order) {
      return NextResponse.json(
        { error: "Order not found or email mismatch." },
        { status: 404 },
      );
    }
    return NextResponse.json({ order });
  } catch {
    return NextResponse.json(
      { error: "Unable to look up the order." },
      { status: 500 },
    );
  }
}
