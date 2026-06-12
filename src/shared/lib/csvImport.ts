import { supabase } from "@/shared/lib/supabase/client";

export type CSVProduct = {
  name: string;
  description: string;
  category: string;
  price: number;
  sale_price?: number;
  stock: number;
  is_featured?: boolean;
  is_new_arrival?: boolean;
  stripe_enabled?: boolean;
};

const splitCSVLine = (line: string): string[] => {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (const ch of line) {
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      result.push(current.replace(/"/g, "").trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.replace(/"/g, "").trim());
  return result;
};

export const parseCSV = (text: string): CSVProduct[] => {
  const lines = text.split("\n").filter((l) => l.trim());
  if (lines.length < 2)
    throw new Error("CSV must have headers and at least one row");

  const headers = splitCSVLine(lines[0]).map((h) => h.toLowerCase());

  const requiredHeaders = ["name", "description", "category", "price", "stock"];
  const missingHeaders = requiredHeaders.filter((h) => !headers.includes(h));
  if (missingHeaders.length > 0) {
    throw new Error(`Missing required headers: ${missingHeaders.join(", ")}`);
  }

  const products: CSVProduct[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = splitCSVLine(lines[i]);
    const row: any = {};

    headers.forEach((header, index) => {
      row[header] = values[index] || "";
    });

    const price = parseFloat(row.price);
    const stock = parseInt(row.stock, 10);

    if (!row.name || row.name.length < 3) {
      throw new Error(`Row ${i}: Product name must be at least 3 characters`);
    }
    if (isNaN(price) || price <= 0) {
      throw new Error(`Row ${i}: Invalid price for ${row.name}`);
    }
    if (isNaN(stock) || stock < 0) {
      throw new Error(`Row ${i}: Invalid stock for ${row.name}`);
    }

    const product: CSVProduct = {
      name: row.name,
      description: row.description,
      category: row.category,
      price,
      stock,
    };

    if (row.sale_price && row.sale_price !== "") {
      product.sale_price = parseFloat(row.sale_price);
    }

    if (row.is_featured) {
      product.is_featured =
        row.is_featured.toLowerCase() === "yes" || row.is_featured === "true";
    }

    if (row.is_new_arrival) {
      product.is_new_arrival =
        row.is_new_arrival.toLowerCase() === "yes" ||
        row.is_new_arrival === "true";
    }

    if (row.stripe_enabled) {
      product.stripe_enabled =
        row.stripe_enabled.toLowerCase() === "yes" ||
        row.stripe_enabled === "true";
    }

    products.push(product);
  }

  return products;
};

export const importProducts = async (
  products: CSVProduct[],
): Promise<{ success: number; failed: number }> => {
  let successCount = 0;
  let failedCount = 0;

  for (const product of products) {
    try {
      const { data, error } = await supabase.functions.invoke(
        "admin-products",
        {
          body: {
            action: "create",
            ...product,
            image_url: null,
            images: [],
          },
        },
      );

      if (error || !data?.success) {
        failedCount++;
      } else {
        successCount++;
      }
    } catch (err) {
      failedCount++;
    }
  }

  return { success: successCount, failed: failedCount };
};
