/**
 * Typography Scale — Luxury Ecommerce Design System
 * 
 * Use these constants for consistent typography across the application.
 * All classes use the design system tokens from index.css and tailwind.config.ts
 */

export const typography = {
  // Page & Hero Titles
  pageTitle: "font-display text-4xl md:text-5xl font-bold text-foreground tracking-tight",
  
  // Section Headings
  sectionHeading: "font-display text-2xl md:text-3xl font-semibold text-foreground tracking-tight",
  
  // Card & Product Titles
  cardTitle: "font-display text-lg font-semibold text-foreground",
  
  // UI Labels & Form Labels
  label: "font-sans text-sm font-medium text-foreground",
  
  // Supporting Text & Descriptions
  body: "font-sans text-sm text-muted-foreground leading-relaxed",
  bodyLarge: "font-sans text-base text-muted-foreground leading-relaxed",
  
  // Price Display
  price: "font-sans text-base font-bold text-primary",
  priceLarge: "font-sans text-xl font-bold text-primary",
  
  // Category & Metadata
  category: "font-sans text-xs font-medium uppercase tracking-wider text-muted-foreground",
  
  // Badge Text (use with badge utilities)
  badge: "font-sans text-xs font-bold",
  
  // Button Text (already handled by Button component)
  button: "font-sans text-sm font-semibold",
} as const;

/**
 * Usage Examples:
 * 
 * <h1 className={typography.pageTitle}>Premium Collection</h1>
 * <h2 className={typography.sectionHeading}>Featured Products</h2>
 * <h3 className={typography.cardTitle}>Luxury Watch</h3>
 * <label className={typography.label}>Email Address</label>
 * <p className={typography.body}>Free shipping on orders over $100</p>
 * <span className={typography.price}>{formatCurrency(price)}</span>
 * <span className={typography.category}>Accessories</span>
 */
