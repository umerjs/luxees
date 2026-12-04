import { NextResponse } from "next/server";
import { getProductBySlugOrIdServer } from "../../../../../lib/products/queries";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  if (!slug || !slug.trim()) {
    return NextResponse.json(
      { error: "Product identifier is required." },
      { status: 400 },
    );
  }

  try {
    const product = await getProductBySlugOrIdServer(slug.trim());
    if (!product) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({ product });
  } catch {
    return NextResponse.json(
      { error: "Unable to load product." },
      { status: 500 },
    );
  }
}
