import { NextResponse } from "next/server";
import { markOrderMessageRead } from "../../../../../lib/order-chat/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: { messageId?: string };
  try {
    body = (await request.json()) as { messageId?: string };
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  if (!body.messageId) {
    return NextResponse.json(
      { error: "messageId is required." },
      { status: 400 },
    );
  }

  try {
    await markOrderMessageRead(body.messageId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Request failed.";
    const status = message.includes("Authentication") ? 401 : 404;
    return NextResponse.json({ error: message }, { status });
  }
}
