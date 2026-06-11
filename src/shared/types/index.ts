// Product types
export type {
  Product,
  ProductVariant,
  ProductImage,
  ProductWithImages,
  ProductWithVariants,
  ProductFull,
  Review,
  ProductView,
} from "@/entities/product/types";

// Cart types
export type {
  CartItem,
  CartItemWithProduct,
  CartItemDisplay,
  AddToCartParams,
  UpdateCartParams,
} from "@/entities/cart/types";

// Order types
export type {
  Order,
  OrderStatus,
  OrderItem,
  OrderWithItems,
  ReturnRequest,
  ReturnStatus,
  ReturnItem,
} from "@/entities/order/types";

// User types
export type {
  Profile,
  UserRole,
  User2FASettings,
  User2FACode,
  NotificationPreferences,
  Notification,
  CustomerAddress,
} from "@/entities/user/types";

// Admin types
export type {
  AdminUser,
  DiscountCode,
  EmailTemplate,
  JobPosting,
  JobApplication,
  Category,
  InventoryAdjustment,
  BulkEmailRequest,
} from "./admin";

// API types
export type {
  ApiResponse,
  PaginatedResponse,
  SupabaseError,
  StripeCheckoutResponse,
  VerifyPaymentResponse,
  RecommendationsResponse,
  SearchSuggestion,
  FileUploadResponse,
  RateLimitResponse,
} from "./api";

// Blog types
export type { BlogPost, BlogCategory } from "@/entities/post/types";

// Form types
export type {
  ContactFormData,
  LoginFormData,
  SignupFormData,
  ProfileFormData,
  ReviewFormData,
  CheckoutFormData,
  ProductFormData,
  DiscountFormData,
} from "./form";

// Database types
export type {
  StorageUploadResult,
  RealtimeProductPayload,
  ProductRow,
  ProductImageRow,
} from "./database";

// Common utility types
export type Nullable<T> = T | null;
export type Optional<T> = T | undefined;
export type ID = string;
export type Timestamp = string;
export type JSONValue =
  | string
  | number
  | boolean
  | null
  | JSONObject
  | JSONArray;
export interface JSONObject {
  [key: string]: JSONValue;
}
export type JSONArray = JSONValue[];
