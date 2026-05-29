import {
  pgTable,
  uuid,
  text,
  numeric,
  integer,
  boolean,
  timestamp,
  jsonb,
  pgEnum,
} from "drizzle-orm/pg-core";

export const appRoleEnum = pgEnum("app_role", [
  "admin",
  "user",
  "delivery",
  "warehouse",
  "support",
  "product_manager",
  "content_creator",
  "employee",
]);

export const orderStatusEnum = pgEnum("order_status", [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
]);

export const authGateStatusEnum = pgEnum("auth_gate_status", [
  "none",
  "email_verify",
  "two_factor",
  "complete",
  "admin_verify",
]);

export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey(),
  email: text("email"),
  full_name: text("full_name"),
  avatar_url: text("avatar_url"),
  phone: text("phone"),
  address: text("address"),
  city: text("city"),
  country: text("country"),
  postal_code: text("postal_code"),
  auth_gate: authGateStatusEnum("auth_gate").default("none").notNull(),
  last_email_verified_at: timestamp("last_email_verified_at", { withTimezone: true }),
  last_2fa_verified_at: timestamp("last_2fa_verified_at", { withTimezone: true }),
  skip_onboarding: boolean("skip_onboarding").default(false).notNull(),
  created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const userRoles = pgTable("user_roles", {
  id: uuid("id").primaryKey().defaultRandom(),
  user_id: uuid("user_id").notNull(),
  role: appRoleEnum("role").notNull().default("user"),
  active: boolean("active").default(true),
  created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const products = pgTable("products", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description"),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  original_price: numeric("original_price", { precision: 10, scale: 2 }),
  category: text("category"),
  image_url: text("image_url"),
  main_image: text("main_image"),
  stock: integer("stock").default(0),
  is_featured: boolean("is_featured").default(false),
  is_sale: boolean("is_sale").default(false),
  sale_price: numeric("sale_price", { precision: 10, scale: 2 }),
  sizes: text("sizes").array(),
  colors: text("colors").array(),
  tags: text("tags").array(),
  sku: text("sku"),
  weight: numeric("weight"),
  created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const productImages = pgTable("product_images", {
  id: uuid("id").primaryKey().defaultRandom(),
  product_id: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  image_url: text("image_url").notNull(),
  is_main: boolean("is_main").default(false),
  sort_order: integer("sort_order").default(0),
  created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const orders = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  user_id: uuid("user_id"),
  status: orderStatusEnum("status").default("pending"),
  total_amount: numeric("total_amount", { precision: 10, scale: 2 }).notNull(),
  subtotal: numeric("subtotal", { precision: 10, scale: 2 }),
  shipping_cost: numeric("shipping_cost", { precision: 10, scale: 2 }).default("0"),
  discount_amount: numeric("discount_amount", { precision: 10, scale: 2 }).default("0"),
  discount_code: text("discount_code"),
  payment_method: text("payment_method"),
  payment_status: text("payment_status").default("pending"),
  shipping_address: jsonb("shipping_address"),
  billing_address: jsonb("billing_address"),
  notes: text("notes"),
  stripe_payment_intent_id: text("stripe_payment_intent_id"),
  stripe_session_id: text("stripe_session_id"),
  created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const orderItems = pgTable("order_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  order_id: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  product_id: uuid("product_id").references(() => products.id),
  product_name: text("product_name").notNull(),
  product_image: text("product_image"),
  quantity: integer("quantity").notNull(),
  unit_price: numeric("unit_price", { precision: 10, scale: 2 }).notNull(),
  total_price: numeric("total_price", { precision: 10, scale: 2 }).notNull(),
  size: text("size"),
  color: text("color"),
});

export const reviews = pgTable("reviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  product_id: uuid("product_id").references(() => products.id, { onDelete: "cascade" }),
  user_id: uuid("user_id"),
  rating: integer("rating").notNull(),
  title: text("title"),
  content: text("content"),
  is_verified: boolean("is_verified").default(false),
  is_approved: boolean("is_approved").default(false),
  created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const discountCodes = pgTable("discount_codes", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(),
  discount_type: text("discount_type").notNull(),
  discount_value: numeric("discount_value", { precision: 10, scale: 2 }).notNull(),
  minimum_purchase: numeric("minimum_purchase", { precision: 10, scale: 2 }).default("0"),
  usage_limit: integer("usage_limit"),
  usage_count: integer("usage_count").default(0),
  valid_from: timestamp("valid_from", { withTimezone: true }).defaultNow(),
  valid_until: timestamp("valid_until", { withTimezone: true }),
  active: boolean("active").default(true),
  created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const storeSettings = pgTable("store_settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  key: text("key").notNull().unique(),
  value: text("value"),
  updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const emailTemplates = pgTable("email_templates", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  subject: text("subject").notNull(),
  html_content: text("html_content").notNull(),
  text_content: text("text_content"),
  variables: text("variables").array(),
  created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const newsletters = pgTable("newsletters", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  subscribed: boolean("subscribed").default(true),
  created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const blogPosts = pgTable("blog_posts", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  content: text("content"),
  excerpt: text("excerpt"),
  image_url: text("image_url"),
  author_id: uuid("author_id"),
  published: boolean("published").default(false),
  published_at: timestamp("published_at", { withTimezone: true }),
  tags: text("tags").array(),
  created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const jobPostings = pgTable("job_postings", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  department: text("department"),
  location: text("location"),
  type: text("type"),
  description: text("description"),
  requirements: text("requirements"),
  is_active: boolean("is_active").default(true),
  created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const jobApplications = pgTable("job_applications", {
  id: uuid("id").primaryKey().defaultRandom(),
  job_posting_id: uuid("job_posting_id").references(() => jobPostings.id),
  full_name: text("full_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  cover_letter: text("cover_letter"),
  resume_url: text("resume_url"),
  status: text("status").default("pending"),
  created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const supportTickets = pgTable("support_tickets", {
  id: uuid("id").primaryKey().defaultRandom(),
  user_id: uuid("user_id"),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  status: text("status").default("open"),
  priority: text("priority").default("normal"),
  created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const returnRequests = pgTable("return_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  order_id: uuid("order_id").references(() => orders.id),
  user_id: uuid("user_id"),
  reason: text("reason").notNull(),
  status: text("status").default("pending"),
  notes: text("notes"),
  created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const advertisements = pgTable("advertisements", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  image_url: text("image_url").notNull(),
  link_url: text("link_url"),
  active: boolean("active").default(true),
  priority: integer("priority").default(0),
  display_frequency: text("display_frequency"),
  start_date: timestamp("start_date", { withTimezone: true }),
  end_date: timestamp("end_date", { withTimezone: true }),
  created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const faqItems = pgTable("faq", {
  id: uuid("id").primaryKey().defaultRandom(),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  category: text("category"),
  sort_order: integer("sort_order").default(0),
  is_active: boolean("is_active").default(true),
  created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const shipments = pgTable("shipments", {
  id: uuid("id").primaryKey().defaultRandom(),
  order_id: uuid("order_id").references(() => orders.id, { onDelete: "cascade" }),
  tracking_number: text("tracking_number"),
  carrier: text("carrier"),
  status: text("status").default("pending"),
  shipped_at: timestamp("shipped_at", { withTimezone: true }),
  estimated_delivery: timestamp("estimated_delivery", { withTimezone: true }),
  delivered_at: timestamp("delivered_at", { withTimezone: true }),
  created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});
