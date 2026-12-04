import { NextResponse } from "next/server";
import { isPrismaConfigured, prisma } from "../../../../lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isPrismaConfigured()) {
    return NextResponse.json({
      ok: true,
      prismaConfigured: false,
      database: "not_configured",
    });
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      ok: true,
      prismaConfigured: true,
      database: "connected",
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        prismaConfigured: true,
        database: "error",
      },
      { status: 503 },
    );
  }
}
