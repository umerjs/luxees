import { NextRequest, NextResponse } from "next/server";
import { listProductsServer } from "../../../../lib/products/queries";
import type { ProductListFilters } from "../../../../lib/products/types";

export const dynamic = "force-dynamic";

function parseOptionalBoolean(value: string | null): boolean | undefined {
  if (value === "true") return true;
  if (value === "false") return false;
  return undefined;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const rawLimit = searchParams.get("limit");

  let limit: number | undefined;
  if (rawLimit !== null) {
    const parsed = Number(rawLimit);
    if (!Number.isInteger(parsed) || parsed < 1) {
      return NextResponse.json(
        { error: "Invalid limit query parameter." },
        { status: 400 },
      );
    }
    limit = Math.min(parsed, 100);
  }

  const filters: ProductListFilters = {
    search: searchParams.get("search") ?? undefined,
    category: searchParams.get("category") ?? undefined,
    featured: parseOptionalBoolean(searchParams.get("featured")),
    newArrivals: parseOptionalBoolean(searchParams.get("newArrivals")),
    inStock: parseOptionalBoolean(searchParams.get("inStock")),
    limit,
  };

  try {
    const result = await listProductsServer(filters);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Unable to load products." },
      { status: 500 },
    );
  }
}
