export const generateProductSchema = (
  product: {
    id: string;
    name: string;
    description: string | null;
    price: number;
    image_url: string | null;
    category: string;
    stock: number;
  },
  storeName: string = "LUXEE",
) => {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description:
      product.description ||
      `${product.name} from ${storeName} premium fashion collection`,
    image: product.image_url || `${window.location.origin}/placeholder.svg`,
    brand: {
      "@type": "Brand",
      name: storeName,
    },
    offers: {
      "@type": "Offer",
      url: `${window.location.origin}/product/${product.id}`,
      priceCurrency: "PKR",
      price: product.price,
      availability:
        product.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
    category: product.category,
    sku: product.id,
  };
};
