import { NextResponse } from "next/server";
import {
  getOrderMessages,
  markOrderMessagesRead,
  sendOrderMessage,
} from "../../../../../../lib/order-chat/server";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  const { orderId } = await context.params;

  try {
    const messages = await getOrderMessages(orderId);
    return NextResponse.json({ messages });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Request failed.";
    const status = message.includes("Authentication") ? 401 : 404;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  const { orderId } = await context.params;

  let body: { content?: string };
  try {
    body = (await request.json()) as { content?: string };
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  try {
    const message = await sendOrderMessage(orderId, body.content ?? "");
    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    const text = error instanceof Error ? error.message : "Request failed.";
    const status = text.includes("Authentication") ? 401 : 400;
    return NextResponse.json({ error: text }, { status });
  }
}

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  const { orderId } = await context.params;

  try {
    await markOrderMessagesRead(orderId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Request failed.";
    const status = message.includes("Authentication") ? 401 : 404;
    return NextResponse.json({ error: message }, { status });
  }
}
