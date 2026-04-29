import { supabase } from "@/integrations/supabase/client";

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

export const parseCSV = (text: string): CSVProduct[] => {
  const lines = text.split("\n").filter((l) => l.trim());
  if (lines.length < 2) throw new Error("CSV must have headers and at least one row");

  const headers = lines[0].split(",").map((h) => h.replace(/"/g, "").trim().toLowerCase());
  
  const requiredHeaders = ["name", "description", "category", "price", "stock"];
  const missingHeaders = requiredHeaders.filter((h) => !headers.includes(h));
  if (missingHeaders.length > 0) {
    throw new Error(`Missing required headers: ${missingHeaders.join(", ")}`);
  }

  const products: CSVProduct[] = [];
  
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(",").map((v) => v.replace(/"/g, "").trim());
    const row: any = {};
    
    headers.forEach((header, index) => {
      row[header] = values[index] || "";
    });

    // Validate and transform
    const product: CSVProduct = {
      name: row.name,
      description: row.description,
      category: row.category,
      price: parseFloat(row.price),
      stock: parseInt(row.stock),
    };

    if (row.sale_price && row.sale_price !== "") {
      product.sale_price = parseFloat(row.sale_price);
    }

    if (row.is_featured) {
      product.is_featured = row.is_featured.toLowerCase() === "yes" || row.is_featured === "true";
    }

    if (row.is_new_arrival) {
      product.is_new_arrival = row.is_new_arrival.toLowerCase() === "yes" || row.is_new_arrival === "true";
    }

    if (row.stripe_enabled) {
      product.stripe_enabled = row.stripe_enabled.toLowerCase() === "yes" || row.stripe_enabled === "true";
    }

    // Validation
    if (!product.name || product.name.length < 3) {
      throw new Error(`Row ${i}: Product name must be at least 3 characters`);
    }
    if (isNaN(product.price) || product.price <= 0) {
      throw new Error(`Row ${i}: Invalid price for ${product.name}`);
    }
    if (isNaN(product.stock) || product.stock < 0) {
      throw new Error(`Row ${i}: Invalid stock for ${product.name}`);
    }

    products.push(product);
  }

  return products;
};

export const importProducts = async (products: CSVProduct[]): Promise<{ success: number; failed: number }> => {
  let success = 0;
  let failed = 0;

  // Batch insert (Supabase supports up to 1000 rows per insert)
  const batchSize = 100;
  
  for (let i = 0; i < products.length; i += batchSize) {
    const batch = products.slice(i, i + batchSize);
    
    try {
      const { error } = await supabase.from("products").insert(
        batch.map((p) => ({
          name: p.name,
          description: p.description,
          category: p.category,
          price: p.price,
          sale_price: p.sale_price || null,
          stock: p.stock,
          is_featured: p.is_featured || false,
          is_new_arrival: p.is_new_arrival || false,
          stripe_enabled: p.stripe_enabled || false,
        }))
      );

      if (error) {
        console.error("Batch insert error:", error);
        failed += batch.length;
      } else {
        success += batch.length;
      }
    } catch (err) {
      console.error("Import error:", err);
      failed += batch.length;
    }
  }

  return { success, failed };
};
