# LUXEES Features – Detailed Documentation

**Generated:** May 30, 2026  
**For complete feature list, see:** [MASTER_FEATURE_INVENTORY.md](MASTER_FEATURE_INVENTORY.md)

This document provides deep-dive explanations of the platform's most complex and important features, including implementation details, data flows, and usage patterns.

---

## Table of Contents

1. [Product Discovery & Recommendations](#product-discovery--recommendations)
2. [Authentication & 2FA](#authentication--2fa)
3. [Multi-Step Checkout](#multi-step-checkout)
4. [Order Management & Real-time Tracking](#order-management--real-time-tracking)
5. [Admin Dashboard & Analytics](#admin-dashboard--analytics)
6. [Product Management with CSV](#product-management-with-csv)
7. [Review Moderation System](#review-moderation-system)
8. [Employee Role Management](#employee-role-management)
9. [Advanced Discount System](#advanced-discount-system)
10. [Email Campaign Management](#email-campaign-management)

---

## Product Discovery & Recommendations

### Overview

The platform implements a sophisticated product discovery system combining traditional filtering, search, and AI-powered recommendations.

### Components Involved

| Component                | Purpose                                | Location                                                                               |
| ------------------------ | -------------------------------------- | -------------------------------------------------------------------------------------- |
| `ProductGrid`            | Renders paginated/virtualized products | [src/components/ProductGrid.tsx](src/components/ProductGrid.tsx)                       |
| `VirtualizedProductGrid` | High-performance grid for 1000+ items  | [src/components/VirtualizedProductGrid.tsx](src/components/VirtualizedProductGrid.tsx) |
| `ProductFilters`         | Category, price, size, rating filters  | [src/components/ProductFilters.tsx](src/components/ProductFilters.tsx)                 |
| `SearchBar`              | Debounced global search                | [src/components/SearchBar.tsx](src/components/SearchBar.tsx)                           |
| `QuickView`              | Modal for quick product preview        | [src/components/QuickView.tsx](src/components/QuickView.tsx)                           |
| `ProductRecommendations` | AI-powered suggestions                 | [src/components/ProductRecommendations.tsx](src/components/ProductRecommendations.tsx) |
| `SmartRelatedProducts`   | ML-enhanced related products           | [src/components/SmartRelatedProducts.tsx](src/components/SmartRelatedProducts.tsx)     |

### Hooks & Services

| Hook/Service              | Purpose                                               |
| ------------------------- | ----------------------------------------------------- |
| `useProducts()`           | Fetch paginated products with filters                 |
| `useProductFilters()`     | Manage filter state (category, price, etc.)           |
| `useProductDetails()`     | Fetch single product with reviews                     |
| `useInfiniteProducts()`   | Infinite scroll loading                               |
| `useProductView()`        | Track recently viewed products                        |
| `recommendationEngine.ts` | Recommendation algorithm (category + price heuristic) |
| `get-products-cached`     | Edge function with Upstash Redis caching              |

### Feature 1: Intelligent Product Filtering

**What it does:**
Customer can filter 1000+ products by multiple criteria and see results instantly.

**Data Flow:**

```
1. Customer visits /products
2. ProductFilters component shows options:
   - Categories (checkboxes)
   - Price range (slider, min/max)
   - Sizes (multi-select)
   - Rating (star rating filter)
   - Availability (in stock, on sale)

3. User selects "Category: Dresses" + "Price: 5000-15000"
4. useProductFilters() updates local state:
   const filters = {
     categories: ['dresses'],
     priceMin: 5000,
     priceMax: 15000,
     availableOnly: true
   }

5. useProducts() detects filter change and queries Supabase:
   SELECT * FROM products
   WHERE category_id IN (SELECT id FROM categories WHERE slug='dresses')
   AND price >= 5000 AND price <= 15000
   AND stock > 0
   ORDER BY created_at DESC
   LIMIT 20 OFFSET 0

6. ProductGrid renders results with virtualization
7. useRoutePreload() preloads /products/[id] for each visible card
```

**Edge Cases:**

- Empty results → EmptyState component shows "No products found"
- 10,000+ results → VirtualizedProductGrid used instead of standard grid
- Mobile viewport → filters move to collapsible side drawer
- User has ads blocker → search still works via API

**Performance:**

- Debounced search (300ms) prevents excessive API calls
- Redis caching stores popular filter combinations
- TanStack Query deduplicates identical requests
- Virtualization renders only visible items (100 products = ~20 DOM nodes)

---

### Feature 2: AI-Powered Product Recommendations

**What it does:**
Shows personalized product suggestions based on browsing history, cart, and purchase patterns.

**Implementation:**

```typescript
// src/lib/recommendationEngine.ts
export const getRecommendations = async (
  customerId: string,
  productId?: string,
  limit: number = 5,
) => {
  // 1. Fetch customer behavior data
  const viewHistory = await getRecentlyViewed(customerId); // Last 10 products
  const cartItems = await getCart(customerId); // Products in cart
  const purchases = await getOrderHistory(customerId); // Past purchases

  // 2. Extract features
  const viewedCategories = viewHistory.map((p) => p.category_id);
  const viewedPriceRange = Math.max(...viewHistory.map((p) => p.price));
  const cartTags = cartItems.flatMap((p) => p.tags); // e.g., ['luxury', 'silk']

  // 3. Query similar products via Supabase
  const recommendations = await supabase
    .from("products")
    .select("*")
    .in("category_id", viewedCategories)
    .lte("price", viewedPriceRange * 1.5) // Similar price point
    .eq("status", "published")
    .neq("id", productId) // Exclude current product
    .limit(limit);

  // 4. AI model would rank by similarity score
  // (Currently using category + price heuristic)
  // TODO: Integrate with ML model (TensorFlow.js or API)

  return recommendations.data;
};
```

**Integration Points:**

| Page/Component | When It Shows                          |
| -------------- | -------------------------------------- |
| Homepage       | "Recommended for you" section (bottom) |
| ProductDetail  | "Similar products" below reviews       |
| Cart           | "Frequently bought together"           |
| OrderSuccess   | "Complete your look" suggestions       |

**Edge Cases:**

- New user with no history → Show trending products instead
- Niche product → Fall back to category-based recommendations
- User opted out → Return empty list

---

## Authentication & 2FA

### Overview

LUXEES supports three authentication methods: email/password, Google OAuth, and two-factor authentication (Email OTP + TOTP).

### Method 1: Email/Password Authentication

**Implementation:**

```typescript
// src/pages/Auth.tsx
const handleEmailSignup = async (email: string, password: string) => {
  // 1. Validate input
  if (!isValidEmail(email)) throw new Error("Invalid email");
  if (password.length < 8) throw new Error("Password too short");

  // 2. Call Supabase Auth endpoint
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${window.location.origin}/auth/callback`,
    },
  });

  if (error) throw error;

  // 3. Create user profile
  await supabase.from("user_profiles").insert({
    user_id: data.user.id,
    email: email,
    created_at: new Date(),
  });

  // 4. Send welcome email
  await supabase.functions.invoke("send-welcome-email", {
    body: { user_id: data.user.id, email },
  });

  // 5. Update AuthContext
  setUser(data.user);
  setSession(data.session);
  navigate("/"); // Redirect to home
};
```

**Supabase Auth Flow (Server-Side):**

```
1. User submits email + password
2. Supabase Auth validates and hashes password with bcrypt
3. Creates record in auth.users table
4. Generates JWT token with exp: now + 1 hour
5. Stores refresh token in secure cookie (httpOnly, sameSite)
6. Returns both tokens to frontend
7. Frontend stores JWT in AuthContext, refresh token in SDK
```

**Password Reset Flow:**

```
1. User clicks "Forgot Password"
2. ForgotPassword page accepts email
3. Calls supabase.auth.resetPasswordForEmail(email)
4. Supabase Auth sends reset email with token
5. User clicks link → redirected to /auth/reset-password?token=xyz
6. Frontend validates token via supabase.auth.verifyOtp()
7. User enters new password
8. supabase.auth.updateUser({ password: newPassword })
9. Redirect to /auth success page
```

### Method 2: Google OAuth 2.0

**Configuration Required:**

```
1. Google Cloud Console
   - Create OAuth 2.0 credentials
   - Add redirect URIs:
     * http://localhost:5000/auth/callback
     * https://luxee-store.vercel.app/auth/callback
     * https://sburayooxkrtspryhlhg.supabase.co/auth/v1/callback

2. Supabase Dashboard
   - Enable Google provider
   - Enter Client ID and Secret
   - Verify redirect URIs match

3. Frontend Supabase config
   - NEXT_PUBLIC_SUPABASE_URL set correctly
   - NEXT_PUBLIC_SUPABASE_ANON_KEY set correctly
```

**OAuth Flow (PKCE):**

```
1. User clicks "Sign in with Google"
2. Frontend generates:
   - code_verifier (random 128-char string)
   - code_challenge = BASE64URL(SHA256(code_verifier))

3. Redirects to Google:
   https://accounts.google.com/o/oauth2/v2/auth?
   client_id=123.apps.googleusercontent.com&
   redirect_uri=https://project.supabase.co/auth/v1/callback&
   code_challenge=xyz&
   code_challenge_method=S256&
   scope=openid%20profile%20email

4. User grants permission
5. Google redirects to Supabase callback with authorization code
6. Supabase backend validates code + code_verifier
7. Exchanges code for Google ID token and access token
8. Extracts user info from ID token:
   - email
   - name
   - picture
9. Creates/updates user in auth.users
10. Generates Supabase JWT and returns to frontend
11. Frontend stores in AuthContext, redirects to home
```

**Code Example (Frontend):**

```typescript
const handleGoogleSignIn = async () => {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
    },
  });

  if (error) {
    toast.error(error.message);
  }
  // Supabase automatically redirects to Google
};
```

### Method 3: Two-Factor Authentication (2FA)

#### Option A: Email OTP

**Setup Flow:**

```typescript
// src/components/EmailTwoFactorSetup.tsx
const setupEmailOTP = async () => {
  // 1. User clicks "Enable Email OTP"
  // 2. Send verification code
  const { error } = await supabase.functions.invoke("send-2fa-code", {
    body: {
      user_id: user.id,
      email: user.email,
    },
  });

  // Backend (Deno edge function):
  // 1. Generate 6-digit OTP
  // 2. Store in Redis with expiry (5 minutes)
  // 3. Send via Resend email
  // 4. Log attempt to audit_logs

  // 3. User receives email with code
  // 4. User enters code in UI (6 digit input)
  // 5. Frontend calls verify function
  const { error: verifyError } = await supabase.functions.invoke(
    "verify-2fa-code",
    {
      body: {
        user_id: user.id,
        code: userEnteredCode,
      },
    },
  );

  // Backend verification:
  // 1. Retrieve OTP from Redis
  // 2. Compare with user input
  // 3. If match, mark user.user_2fa_settings.email_otp_enabled = true
  // 4. Return success

  if (!verifyError) {
    toast.success("Email 2FA enabled!");
    setTwoFAEnabled(true);
  }
};
```

**Login Flow with Email OTP:**

```
1. User visits /auth and enters email + password
2. Backend validates credentials
3. If user has 2FA enabled:
   - Send OTP to email
   - Return 2FA session (not full session)
4. Frontend shows "Enter 2FA Code" screen
5. User enters 6-digit code
6. Frontend calls verify-2fa-code function
7. Backend validates code
8. If correct:
   - Return full JWT session
   - Mark 2FA requirement satisfied in JWT claim
9. Frontend redirects to dashboard
```

**Code (with rate limiting):**

```typescript
// supabase/functions/check-otp-rate-limit/index.ts
export async function check2FAAttempts(userId: string) {
  const key = `otp:attempts:${userId}`;
  const redis = new Redis({
    url: Deno.env.get("UPSTASH_REDIS_REST_URL"),
    token: Deno.env.get("UPSTASH_REDIS_REST_TOKEN"),
  });

  const attempts = await redis.incr(key);
  if (attempts === 1) {
    await redis.expire(key, 3600); // 1 hour
  }

  if (attempts > 5) {
    throw new Error("Too many OTP attempts. Try again in 1 hour.");
  }

  return attempts;
}
```

#### Option B: TOTP (Authenticator App)

**Setup Flow:**

```typescript
// src/components/TwoFactorSetup.tsx
import QRCode from "qrcode";

const setupTOTP = async () => {
  // 1. Call toggle-2fa edge function which generates TOTP secret
  const { data, error } = await supabase.functions.invoke("toggle-2fa", {
    body: { user_id: user.id, action: "enable" },
  });

  // Backend generates TOTP secret and stores in user_2fa_settings.totp_secret
  // Returns the secret for QR code generation

  if (error) {
    toast.error(error.message);
    return;
  }

  const secret = data.secret; // e.g., "JBSWY3DPEBLW64TMMQ======"
  const userName = user.email;
  const issuer = "LUXEES";

  // 2. Generate QR code (using a library like qrcode)
  const otpauth_url = `otpauth://totp/${issuer}:${userName}?secret=${secret}&issuer=${issuer}`;

  // 3. Display QR code to user
  // User scans with Google Authenticator / Authy

  // 4. User enters 6-digit code from authenticator
  // 5. Frontend verifies via verify-2fa-code
  const { error: verifyError } = await supabase.functions.invoke(
    "verify-2fa-code",
    {
      body: {
        user_id: user.id,
        code: userEnteredCode,
      },
    },
  );

  // Backend:
  // 1. Retrieves stored TOTP secret from user_2fa_settings.totp_secret
  // 2. Uses constant-time comparison to verify OTP
  // 3. On success: 2FA is enabled, user_2fa_settings.enabled = true

  if (!verifyError) {
    toast.success("Authenticator app enabled!");
  }
};
```

**Login Flow with TOTP:**

```
1. User enters email + password
2. If TOTP enabled, ask for authenticator code
3. User enters 6-digit code from app
4. Backend verifies via TOTP library
5. If valid, grant full session
6. If invalid, reject login
```

### Session Management

**Token Lifecycle:**

```
JWT Token Lifespan:
Access Token: 1 hour
Refresh Token: 7 days

When Access Token Expires:
1. Supabase SDK detects expiry
2. Automatically calls refresh endpoint
3. Uses refresh token to get new access token
4. Transparent to frontend
5. No user interaction needed

Logout:
1. User clicks "Sign Out"
2. Frontend calls supabase.auth.signOut()
3. Backend invalidates session
4. Frontend clears:
   - AuthContext.user = null
   - TanStack Query cache cleared
   - localStorage guest cart cleared (optional)
5. Redirect to /auth
```

---

## Multi-Step Checkout

### Overview

A sophisticated 4-step checkout flow handling contact info, shipping address, delivery method, and payment processing.

### Step 1: Contact Information

**Purpose:** Capture or confirm customer email and phone

```typescript
// src/components/checkout/ContactInformation.tsx
const ContactInformationStep = () => {
  const form = useForm({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      email: user?.email || '',
      phone: user?.phone || ''
    }
  });

  // Validation rules (Zod):
  // - email: valid email format
  // - phone: starts with +92 or 03, 10-11 digits
  // - optional: checkbox to create account + subscribe

  return (
    <Form {...form}>
      <FormField
        name="email"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Email Address</FormLabel>
            <FormControl>
              <Input type="email" placeholder="you@example.com" {...field} />
            </FormControl>
            <FormMessage /> {/* Shows validation errors */}
          </FormItem>
        )}
      />
      {/* Similar for phone */}
    </Form>
  );
};
```

**Data Stored:**

```typescript
const contactData = {
  email: "customer@example.com",
  phone: "+923001234567",
  optInNewsletter: true,
  saveForFutureUse: true, // For guest checkout
};
```

### Step 2: Shipping Address

**Purpose:** Collect or select saved shipping address

```typescript
// src/components/checkout/ShippingAddress.tsx
const ShippingAddressStep = () => {
  const { user } = useAuth();
  const savedAddresses = useQuery({
    queryKey: ['addresses', user.id],
    queryFn: () => supabase
      .from('user_addresses')
      .select('*')
      .eq('user_id', user.id)
  });

  return (
    <>
      {/* Tab 1: Select Saved Address */}
      {savedAddresses.data?.length > 0 && (
        <SavedAddressSelector
          addresses={savedAddresses.data}
          onSelect={setSelectedAddress}
        />
      )}

      {/* Tab 2: Enter New Address */}
      <div>
        <input label="Street Address" {...addressForm} />
        <input label="City" {...addressForm} />
        <select label="Province">
          <option>Sindh</option>
          <option>Punjab</option>
          <option>KPK</option>
          <option>Balochistan</option>
        </select>
        <input label="Postal Code" />
        <input label="Apartment/Suite (optional)" />
        <Checkbox label="Save for future purchases" />
      </div>
    </>
  );
};
```

**Validation:**

```typescript
// src/lib/validation/checkout.ts
const addressSchema = z.object({
  street: z.string().min(5, "Street too short"),
  city: z.string().min(2),
  province: z.enum(["Sindh", "Punjab", "KPK", "Balochistan"]),
  postalCode: z.string().regex(/^\d{5}$/, "Invalid postal code"),
  apartment: z.string().optional(),
  isDefault: z.boolean().default(false),
});
```

### Step 3: Delivery Method

**Purpose:** Select shipping speed and carrier

```typescript
// src/components/checkout/DeliveryMethod.tsx
const DeliveryMethodStep = () => {
  // Fetch available shipping methods
  const shippingMethods = [
    {
      id: 'standard',
      name: 'Standard Delivery',
      days: '5-7 business days',
      cost: 299,
      carrier: 'TCS / Leopards'
    },
    {
      id: 'express',
      name: 'Express Delivery',
      days: '2-3 business days',
      cost: 599,
      carrier: 'TCS Express / Speedway'
    },
    {
      id: 'same-day',
      name: 'Same-Day (Karachi/Lahore only)',
      days: 'Same day 6 PM',
      cost: 999,
      carrier: 'TCS Same Day / Leopards'
    }
  ];

  return (
    <RadioGroup onValueChange={setDeliveryMethod}>
      {shippingMethods.map(method => (
        <Label key={method.id}>
          <RadioGroupItem value={method.id} />
          <span className="ml-2">
            {method.name} - {method.days} - {method.cost} PKR
          </span>
        </Label>
      ))}
    </RadioGroup>
  );
};
```

**Business Logic:**

- Standard: 299 PKR, any address
- Express: 599 PKR, any address
- Same-Day: 999 PKR, Karachi/Lahore only
- Free shipping: If order > 5000 PKR (standard only)

### Step 4: Payment Method & Summary

```typescript
// src/components/checkout/PaymentMethod.tsx
const PaymentMethodStep = () => {
  const cart = useCart();
  const subtotal = calculateSubtotal(cart.items); // Sum of (price × qty)
  const deliveryCost = getDeliveryCharge(deliveryMethod);
  const discountAmount = calculateDiscount(promoCode, subtotal);
  const tax = (subtotal - discountAmount) * 0.17; // 17% tax
  const total = subtotal + deliveryCost + tax - discountAmount;

  return (
    <>
      <OrderSummary
        subtotal={subtotal}
        discountAmount={discountAmount}
        deliveryCost={deliveryCost}
        tax={tax}
        total={total}
      />

      {/* Stripe Payment */}
      <StripeCheckoutButton
        amount={Math.round(total * 100)} // Convert to cents
        onSuccess={handlePaymentSuccess}
        onError={handlePaymentError}
      />
    </>
  );
};
```

### Order Creation (Backend Flow)

**Edge Function: `stripe-checkout`**

```typescript
// supabase/functions/stripe-checkout/index.ts
export async function handleStripeCheckout(req: Request) {
  const { cartItems, deliveryMethod, promoCode, userEmail } = await req.json();

  // 1. Validate cart items are in stock
  for (const item of cartItems) {
    const { data: product } = await supabase
      .from("products")
      .select("stock")
      .eq("id", item.productId)
      .single();

    if (product.stock < item.quantity) {
      throw new Error(`${item.name} is out of stock`);
    }
  }

  // 2. Apply discount code and lock it
  const discountData = await supabase.rpc("apply_discount_code", {
    p_code: promoCode,
    p_order_amount: calculateSubtotal(cartItems),
  });

  // 3. Calculate totals
  const subtotal = calculateSubtotal(cartItems);
  const discount = discountData?.discount_amount || 0;
  const delivery = getDeliveryCharge(deliveryMethod);
  const tax = (subtotal - discount) * 0.17;
  const total = subtotal + delivery + tax - discount;

  // 4. Create Stripe checkout session
  const session = await stripe.checkout.sessions.create({
    payment_method_types: ["card"],
    line_items: cartItems.map((item) => ({
      price_data: {
        currency: "pkr",
        product_data: {
          name: item.name,
          images: [item.image],
        },
        unit_amount: Math.round(item.price * 100),
      },
      quantity: item.quantity,
    })),
    mode: "payment",
    success_url: `${SITE_URL}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${SITE_URL}/checkout`,
    customer_email: userEmail,
    metadata: {
      orderId: generateOrderId(),
      discountCode: promoCode || "none",
    },
  });

  return { sessionId: session.id };
}
```

**Stripe Webhook Handler: `stripe-webhook`**

```typescript
// supabase/functions/stripe-webhook/index.ts
export async function handleStripeWebhook(req: Request) {
  const signature = req.headers.get("stripe-signature");
  let event;

  try {
    // 1. Verify webhook signature
    event = stripe.webhooks.constructEvent(
      await req.text(),
      signature,
      Deno.env.get("STRIPE_WEBHOOK_SECRET"),
    );
  } catch (err) {
    return new Response(`Webhook error: ${err.message}`, { status: 400 });
  }

  // 2. Handle payment success
  if (event.type === "checkout.session.completed") {
    const session = event.data.object;

    // 3. Get order data from session metadata
    const orderId = session.metadata.orderId;

    // 4. Atomically:
    //    a. Reduce stock for all items
    //    b. Create order record
    //    c. Create order_items records
    //    d. Mark discount code as used
    //    e. Send order confirmation email
    //    f. Log payment record

    const { error } = await supabase
      .from("orders")
      .update({
        status: "confirmed",
        payment_status: "paid",
        paid_at: new Date(),
      })
      .eq("id", orderId);

    if (!error) {
      await supabase.functions.invoke("send-order-confirmation", {
        body: { orderId },
      });
    }
  }

  return new Response("OK", { status: 200 });
}
```

---

## Order Management & Real-time Tracking

### Order Creation

**Database Schema:**

```sql
-- orders table
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending', -- pending, processing, shipped, delivered, cancelled
  total_amount NUMERIC(10,2),
  discount_amount NUMERIC(10,2) DEFAULT 0,
  delivery_cost NUMERIC(10,2),
  tax_amount NUMERIC(10,2),
  payment_status TEXT, -- unpaid, paid, refunded
  delivery_method TEXT, -- standard, express, same-day
  shipping_address JSONB, -- {street, city, province, postal_code}
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);

-- order_items table (line items)
CREATE TABLE order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id),
  quantity INTEGER NOT NULL,
  price NUMERIC(10,2), -- price at time of order
  size TEXT,
  color TEXT
);

-- order_shipments table (tracking)
CREATE TABLE order_shipments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  status TEXT, -- pending, picked, packed, shipped, in-transit, delivered
  tracking_number TEXT,
  carrier TEXT, -- TCS, Leopards, Speedway, etc.
  shipped_at TIMESTAMP,
  delivery_partner_id UUID REFERENCES auth.users(id), -- Delivery staff
  estimated_delivery TIMESTAMP,
  actual_delivery TIMESTAMP
);

-- Row-Level Security Policy
CREATE POLICY "customers_can_only_view_own_orders" ON orders
  FOR SELECT
  USING (auth.uid() = user_id OR EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_id = auth.uid() AND (role = 'admin' OR role = 'support')
  ));
```

### Real-time Order Tracking

**Frontend Hook:**

```typescript
// src/hooks/useOrderTracking.ts
export const useOrderTracking = (orderId: string) => {
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    // 1. Initial fetch
    const fetchOrder = async () => {
      const { data } = await supabase
        .from("orders")
        .select(
          `
          *,
          order_items(*),
          order_shipments(
            *,
            delivery_partner:delivery_partner_id(email, phone)
          )
        `,
        )
        .eq("id", orderId)
        .single();

      setOrder(data);
    };

    fetchOrder();

    // 2. Subscribe to real-time updates
    const subscription = supabase
      .channel(`order:${orderId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "order_shipments",
          filter: `order_id=eq.${orderId}`,
        },
        (payload) => {
          // Shipment status changed
          setOrder((prev) => ({
            ...prev,
            order_shipments: [payload.new],
          }));

          // 3. Send push notification
          if (Notification.permission === "granted") {
            new Notification("Order Update", {
              body: `Your order ${orderId} is now ${payload.new.status}`,
              icon: "/logo.png",
            });
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeAllChannels();
    };
  }, [orderId]);

  return order;
};
```

**Component Usage:**

```typescript
// src/pages/TrackOrder.tsx
export const TrackOrder = ({ orderId }: { orderId: string }) => {
  const order = useOrderTracking(orderId);

  if (!order) return <PageLoader />;

  const statuses = [
    { status: 'pending', label: 'Order Placed', icon: CheckCircle },
    { status: 'processing', label: 'Processing', icon: Loader },
    { status: 'shipped', label: 'Shipped', icon: Truck },
    { status: 'in-transit', label: 'In Transit', icon: MapPin },
    { status: 'delivered', label: 'Delivered', icon: CheckCircle2 }
  ];

  const currentIndex = statuses.findIndex(s => s.status === order.status);

  return (
    <div>
      {/* Timeline */}
      <div className="flex gap-2">
        {statuses.map((item, idx) => (
          <div key={item.status} className="flex flex-col items-center">
            <div className={idx <= currentIndex ? 'bg-green-500' : 'bg-gray-300'}>
              <item.icon className="w-6 h-6" />
            </div>
            <span className="text-sm">{item.label}</span>
            {idx < statuses.length - 1 && (
              <div className={idx < currentIndex ? 'bg-green-500' : 'bg-gray-300'} style={{height: '20px'}} />
            )}
          </div>
        ))}
      </div>

      {/* Delivery Partner Info */}
      {order.order_shipments?.[0]?.delivery_partner && (
        <Card className="mt-4">
          <CardHeader>Delivery Partner</CardHeader>
          <CardContent>
            <p>Email: {order.order_shipments[0].delivery_partner.email}</p>
            <p>Phone: {order.order_shipments[0].delivery_partner.phone}</p>
            <p>Estimated Delivery: {formatDate(order.order_shipments[0].estimated_delivery)}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
```

### Order Status Transitions (Admin)

**State Machine:**

```
pending → processing → shipped → in-transit → delivered
   ↓
cancelled (only from pending/processing)

Returns flow:
delivered → return_requested → return_approved → return_shipped → refunded
```

**Admin Component:**

```typescript
// src/pages/AdminOrders.tsx
const updateOrderStatus = async (orderId: string, newStatus: string) => {
  // 1. Validate transition is allowed
  const validTransitions = {
    pending: ["processing", "cancelled"],
    processing: ["shipped", "cancelled"],
    shipped: ["in-transit"],
    "in-transit": ["delivered"],
  };

  if (!validTransitions[currentStatus]?.includes(newStatus)) {
    throw new Error(`Cannot transition from ${currentStatus} to ${newStatus}`);
  }

  // 2. Update order
  const { error } = await supabase
    .from("orders")
    .update({
      status: newStatus,
      updated_at: new Date(),
    })
    .eq("id", orderId);

  // 3. Create audit log entry
  if (!error) {
    await supabase.from("audit_logs").insert({
      action: "order_status_update",
      resource_type: "order",
      resource_id: orderId,
      old_value: currentStatus,
      new_value: newStatus,
      user_id: adminUserId,
      created_at: new Date(),
    });

    // 4. Send notification to customer via send-order-confirmation
    await supabase.functions.invoke("send-order-confirmation", {
      body: { orderId, type: newStatus },
    });
  }
};
```

---

## Admin Dashboard & Analytics

### Dashboard Components

```typescript
// src/pages/AdminDashboard.tsx
export const AdminDashboard = () => {
  const stats = useAdminDashboardStats(); // Calls get-dashboard-stats function

  return (
    <div className="grid grid-cols-4 gap-4">
      {/* KPI Cards */}
      <Card>
        <CardContent>
          <p className="text-sm text-gray-600">Revenue (30 days)</p>
          <p className="text-2xl font-bold">{formatCurrency(stats.revenue)}</p>
          <TrendIndicator value={stats.revenueChange} /> {/* +12% */}
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <p className="text-sm">Total Orders</p>
          <p className="text-2xl font-bold">{stats.orderCount}</p>
          <TrendIndicator value={stats.orderChange} />
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <p className="text-sm">Avg Order Value</p>
          <p className="text-2xl">{formatCurrency(stats.avgOrderValue)}</p>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <p className="text-sm">Conversion Rate</p>
          <p className="text-2xl">{(stats.conversionRate * 100).toFixed(2)}%</p>
        </CardContent>
      </Card>

      {/* Charts */}
      <Card className="col-span-2">
        <CardHeader>Revenue Trend (30 days)</CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={stats.revenueData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="revenue" stroke="#8884d8" />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="col-span-2">
        <CardHeader>Order Status Distribution</CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={stats.orderStatusData} dataKey="count" label>
                {stats.orderStatusData.map(entry => (
                  <Cell key={entry.status} fill={statusColors[entry.status]} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
};
```

**Backend Statistics Function:**

```typescript
// supabase/functions/get-dashboard-stats/index.ts
export async function getDashboardStats(req: Request) {
  const userId = jwt.verify(req.headers.get("Authorization"));

  // 1. Check admin role
  const isAdmin = await checkAdminRole(userId);
  if (!isAdmin) throw new Error("Unauthorized");

  // 2. Revenue (last 30 days)
  const { data: orders } = await supabase
    .from("orders")
    .select("total_amount, created_at")
    .gte("created_at", new Date(Date.now() - 30 * 24 * 60 * 60 * 1000))
    .eq("payment_status", "paid");

  const revenue = orders.reduce((sum, o) => sum + o.total_amount, 0);

  // 3. Order count
  const orderCount = orders.length;

  // 4. Avg order value
  const avgOrderValue = revenue / orderCount || 0;

  // 5. Conversion rate (orders / visitors)
  // Using Google Analytics data (would require API call)
  const conversionRate = await getGAConversionRate();

  // 6. Charts data (daily breakdown)
  const revenueData = aggregateByDay(orders);

  // 7. Order status distribution
  const { data: allOrders } = await supabase
    .from("orders")
    .select("status, count(*)");

  const orderStatusData = allOrders;

  return {
    revenue,
    orderCount,
    avgOrderValue,
    conversionRate,
    revenueData,
    orderStatusData,
    revenueChange: (revenue / prevRevenue - 1) * 100, // YoY
  };
}
```

---

## Product Management with CSV

### CSV Import System

**Supported Format:**

```csv
name,price,description,category_id,stock,status,images,sizes,colors
"Premium Silk Dress",15000,"100% authentic silk, luxury blend",1,50,published,"https://example.com/img1.jpg;https://example.com/img2.jpg","XS;S;M;L;XL","Black;Ivory"
"Italian Leather Shoes",8000,"Hand-stitched leather from Italy",2,25,published,"https://example.com/shoe1.jpg","36;37;38;39;40;41;42",Brown
```

**CSV Import Hook:**

```typescript
// src/lib/csvImport.ts
export const importProductsFromCSV = async (file: File) => {
  const text = await file.text();
  const lines = text.split("\n");
  const header = parseCSVLine(lines[0]);

  // Validate header
  const requiredColumns = [
    "name",
    "price",
    "description",
    "category_id",
    "stock",
  ];
  const missingColumns = requiredColumns.filter((col) => !header.includes(col));

  if (missingColumns.length > 0) {
    throw new Error(`Missing required columns: ${missingColumns.join(", ")}`);
  }

  const products = [];
  const errors = [];

  for (let i = 1; i < lines.length; i++) {
    try {
      const values = parseCSVLine(lines[i]);
      const product = {};

      header.forEach((col, idx) => {
        product[col] = values[idx];
      });

      // Validate product
      const validationResult = productSchema.safeParse(product);
      if (!validationResult.success) {
        errors.push({
          row: i + 1,
          error: validationResult.error.errors[0].message,
        });
        continue;
      }

      // Transform data
      const transformed = {
        name: product.name,
        price: parseFloat(product.price),
        description: product.description,
        category_id: product.category_id,
        stock: parseInt(product.stock),
        status: product.status || "draft",
        images: (product.images || "").split(";").filter(Boolean),
        variants: buildVariants(product.sizes, product.colors),
      };

      products.push(transformed);
    } catch (err) {
      errors.push({
        row: i + 1,
        error: err.message,
      });
    }
  }

  return { products, errors };
};

// Usage in AdminProducts page
const handleCSVImport = async (file: File) => {
  try {
    const { products, errors } = await importProductsFromCSV(file);

    if (errors.length > 0) {
      setImportErrors(errors);
      toast.error(`${errors.length} rows failed validation`);
    }

    setProductPreview(products.slice(0, 5)); // Show first 5
    setReadyToImport(true);
  } catch (err) {
    toast.error(err.message);
  }
};
```

**Batch Import (Backend):**

```typescript
// When user confirms import
const confirmImport = async () => {
  const { error } = await supabase.from("products").insert(products);

  if (error) {
    toast.error("Import failed");
    return;
  }

  // Log import action
  await supabase.from("audit_logs").insert({
    action: "csv_product_import",
    details: { row_count: products.length },
    user_id: adminUserId,
    created_at: new Date(),
  });

  toast.success(`${products.length} products imported`);
};
```

---

## Review Moderation System

### Review Submission Flow

```typescript
// src/components/ReviewForm.tsx
export const ReviewForm = ({ productId }: { productId: string }) => {
  const form = useForm({
    resolver: zodResolver(reviewSchema),
    defaultValues: {
      rating: 5,
      title: '',
      content: '',
      verified: false // Auto-marked if user purchased product
    }
  });

  const onSubmit = async (data: ReviewFormData) => {
    // 1. Verify user purchased this product
    const hasPurchased = await checkUserPurchasedProduct(productId);
    if (!hasPurchased) {
      toast.error('You must purchase this product to leave a review');
      return;
    }

    // 2. Check for duplicate review
    const existingReview = await supabase
      .from('product_reviews')
      .select('id')
      .eq('product_id', productId)
      .eq('user_id', user.id)
      .single();

    if (existingReview.data) {
      toast.error('You already reviewed this product');
      return;
    }

    // 3. Insert review
    const { data: review, error } = await supabase
      .from('product_reviews')
      .insert({
        product_id: productId,
        user_id: user.id,
        rating: data.rating,
        title: data.title,
        content: data.content,
        verified: hasPurchased,
        status: 'pending' // Needs moderation
      })
      .select()
      .single();

    if (error) throw error;

    // 4. Send moderation notification
    await supabase.functions.invoke('send-review-notification', {
      body: {
        reviewId: review.id,
        productId,
        rating: review.rating
      }
    });

    toast.success('Review submitted! Pending admin approval.');
  };

  return (
    <Form {...form}>
      {/* Form fields */}
    </Form>
  );
};
```

### Moderation Dashboard

```typescript
// src/pages/AdminReviews.tsx
export const AdminReviews = () => {
  const [filter, setFilter] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const { data: reviews } = useQuery({
    queryKey: ['reviews', filter],
    queryFn: () => supabase
      .from('product_reviews')
      .select(`
        *,
        product:products(name, id),
        user:auth.users(email)
      `)
      .eq('status', filter)
      .order('created_at', { ascending: false })
  });

  const approveReview = async (reviewId: string) => {
    const { error } = await supabase
      .from('product_reviews')
      .update({ status: 'approved', moderated_at: new Date() })
      .eq('id', reviewId);

    if (!error) {
      toast.success('Review approved');
      // Refetch
    }
  };

  const rejectReview = async (reviewId: string, reason?: string) => {
    const { error } = await supabase
      .from('product_reviews')
      .update({
        status: 'rejected',
        moderation_notes: reason,
        moderated_at: new Date()
      })
      .eq('id', reviewId);

    if (!error) {
      toast.success('Review rejected');
    }
  };

  const featureReview = async (reviewId: string) => {
    const { error } = await supabase
      .from('product_reviews')
      .update({ is_featured: true })
      .eq('id', reviewId);

    if (!error) {
      toast.success('Review featured');
    }
  };

  return (
    <>
      {/* Tabs for pending/approved/rejected */}
      <Tabs value={filter} onValueChange={setFilter}>
        <TabsList>
          <TabsTrigger value="pending">Pending ({pendingCount})</TabsTrigger>
          <TabsTrigger value="approved">Approved ({approvedCount})</TabsTrigger>
          <TabsTrigger value="rejected">Rejected ({rejectedCount})</TabsTrigger>
        </TabsList>

        <TabsContent value={filter}>
          {/* Table of reviews */}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Rating</TableHead>
                <TableHead>Review</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reviews.map(review => (
                <TableRow key={review.id}>
                  <TableCell>{review.product.name}</TableCell>
                  <TableCell>
                    <StarRating rating={review.rating} readOnly />
                  </TableCell>
                  <TableCell>{review.content.substring(0, 100)}...</TableCell>
                  <TableCell>
                    {filter === 'pending' && (
                      <>
                        <Button size="sm" onClick={() => approveReview(review.id)}>
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => rejectReview(review.id)}
                        >
                          Reject
                        </Button>
                      </>
                    )}
                    {filter === 'approved' && (
                      <Button
                        size="sm"
                        variant={review.is_featured ? 'default' : 'outline'}
                        onClick={() => featureReview(review.id)}
                      >
                        {review.is_featured ? 'Featured' : 'Feature'}
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>
      </Tabs>
    </>
  );
};
```

---

## Advanced Discount System

### Discount Code Creation

```typescript
// src/components/admin/DiscountCodeDialog.tsx
interface DiscountCode {
  code: string; // e.g., "SUMMER20"
  type: "fixed" | "percentage"; // Fixed amount or percentage
  value: number; // Amount or percentage
  maxUses: number; // Total uses allowed
  maxUsesPerUser: number; // Uses per customer
  minOrderAmount: number; // Minimum order value
  expiryDate: Date;
  applicableCategories?: string[]; // Apply to specific categories only
  excludeCategories?: string[];
  status: "active" | "inactive";
}

export const createDiscountCode = async (data: DiscountCode) => {
  // 1. Validate code format (alphanumeric, 3-20 chars)
  if (!/^[A-Z0-9]{3,20}$/.test(data.code)) {
    throw new Error("Invalid code format");
  }

  // 2. Check code doesn't exist
  const existing = await supabase
    .from("discount_codes")
    .select("id")
    .eq("code", data.code)
    .single();

  if (existing.data) {
    throw new Error("Code already exists");
  }

  // 3. Insert discount code
  const { error } = await supabase.from("discount_codes").insert({
    ...data,
    created_by: adminUserId,
    created_at: new Date(),
  });

  if (error) throw error;

  toast.success(`Discount code ${data.code} created`);
};
```

### Discount Validation During Checkout

```typescript
// supabase/functions/checkout/index.ts (discount validation inline)
export async function validateDiscountCode(
  code: string,
  orderAmount: number,
  userId: string,
) {
  // 1. Retrieve discount code
  const { data: discountCode } = await supabase
    .from("discount_codes")
    .select("*")
    .eq("code", code)
    .eq("status", "active")
    .single();

  if (!discountCode) {
    throw new Error("Invalid discount code");
  }

  // 2. Check expiry date
  if (new Date(discountCode.expiryDate) < new Date()) {
    throw new Error("Discount code expired");
  }

  // 3. Check minimum order amount
  if (orderAmount < discountCode.minOrderAmount) {
    throw new Error(
      `Minimum order amount ${discountCode.minOrderAmount} required`,
    );
  }

  // 4. Check global usage limit
  const { count: globalUses } = await supabase
    .from("discount_code_usage")
    .select("*", { count: "exact" })
    .eq("discount_code_id", discountCode.id);

  if (globalUses >= discountCode.maxUses) {
    throw new Error("Discount code usage limit reached");
  }

  // 5. Check per-user usage limit
  const { count: userUses } = await supabase
    .from("discount_code_usage")
    .select("*", { count: "exact" })
    .eq("discount_code_id", discountCode.id)
    .eq("user_id", userId);

  if (userUses >= discountCode.maxUsesPerUser) {
    throw new Error("You have already used this code");
  }

  // 6. Calculate discount amount
  const discountAmount =
    discountCode.type === "fixed"
      ? Math.min(discountCode.value, orderAmount) // Don't exceed order value
      : (orderAmount * discountCode.value) / 100;

  return {
    valid: true,
    discountAmount,
    discountType: discountCode.type,
    discountValue: discountCode.value,
  };
}
```

---

## Email Campaign Management

### Campaign Creation

```typescript
// src/pages/AdminEmails.tsx
interface EmailCampaign {
  name: string;
  subject: string;
  templateId: string; // Use predefined template
  recipientList: string[]; // Customer emails
  sendTime: Date;
  trackOpens: boolean;
  trackClicks: boolean;
  status: "draft" | "scheduled" | "sent";
}

export const createEmailCampaign = async (data: EmailCampaign) => {
  // 1. Validate recipient list
  const validEmails = data.recipientList.filter((email) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
  );

  if (validEmails.length === 0) {
    throw new Error("No valid email addresses");
  }

  // 2. Create campaign record
  const { data: campaign } = await supabase
    .from("email_campaigns")
    .insert({
      ...data,
      recipient_count: validEmails.length,
      created_by: adminUserId,
    })
    .select()
    .single();

  // 3. Queue emails for sending
  for (const email of validEmails) {
    await supabase.from("email_queue").insert({
      campaign_id: campaign.id,
      recipient_email: email,
      status: "queued",
      scheduled_at: data.sendTime,
    });
  }

  toast.success(`Campaign created with ${validEmails.length} recipients`);

  return campaign;
};
```

### Campaign Sending (Edge Function)

```typescript
// Scheduled job that runs every 5 minutes
export async function sendQueuedEmails() {
  // 1. Get queued emails due to send
  const { data: queue } = await supabase
    .from("email_queue")
    .select(
      `
      *,
      campaign:email_campaigns(
        subject,
        template_id,
        body
      )
    `,
    )
    .eq("status", "queued")
    .lte("scheduled_at", new Date())
    .limit(100); // Batch of 100

  for (const email of queue) {
    try {
      // 2. Send via Resend
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "campaigns@luxee-store.com",
          to: email.recipient_email,
          subject: email.campaign.subject,
          html: email.campaign.body,
          headers: {
            "X-Campaign-ID": email.campaign_id,
            "X-Recipient-ID": email.id,
          },
        }),
      });

      const result = await response.json();

      // 3. Update queue status
      await supabase
        .from("email_queue")
        .update({
          status: "sent",
          sent_at: new Date(),
          resend_id: result.id,
        })
        .eq("id", email.id);
    } catch (err) {
      // Log error
      await supabase
        .from("email_queue")
        .update({
          status: "failed",
          error_message: err.message,
        })
        .eq("id", email.id);
    }
  }
}
```

---

## Employee Role Management

### Role Types & Permissions

```typescript
// src/lib/abilities.ts
import { AbilityBuilder, defineAbility } from "@casl/ability";

export const defineAbilities = (role: string, userId: string) => {
  const { can, cannot, build } = new AbilityBuilder(Ability);

  switch (role) {
    case "admin":
      // Full access
      can("manage", "all");
      break;

    case "delivery":
      // Delivery staff
      can("read", "orders", { delivery_partner_id: userId });
      can("update", "orders", {
        delivery_partner_id: userId,
        fields: ["status", "actual_delivery"],
      });
      can("read", "products");
      can("read", "customers");
      break;

    case "warehouse":
      // Warehouse staff
      can("read", "products");
      can("update", "products", {
        fields: ["stock"],
      });
      can("read", "inventory_logs");
      can("create", "inventory_logs");
      can("read", "orders");
      break;

    case "support":
      // Customer support
      can("read", "orders");
      can("read", "customers");
      can("update", "orders", {
        fields: ["status"],
      });
      can("read", "support_tickets");
      can("create", "support_tickets");
      can("update", "support_tickets", {
        fields: ["status", "notes"],
      });
      break;

    case "product_manager":
      // Product management
      can(["create", "read", "update", "delete"], "products");
      can("read", "product_reviews");
      can("update", "product_reviews", {
        fields: ["status", "is_featured"],
      });
      can(["create", "read", "update"], "discount_codes");
      break;

    case "content_creator":
      // Blog & content
      can(["create", "read", "update", "delete"], "blog_posts");
      can(["create", "read", "update", "delete"], "faqs");
      can("read", "products");
      break;

    case "customer":
      // Regular customer
      can("read", "products");
      can("read", "orders", { user_id: userId });
      can("create", "product_reviews");
      can("read", "product_reviews");
      break;

    default:
      // Public (no special permissions)
      can("read", "products", { published: true });
  }

  return build();
};
```

### Employee Hiring Flow

```typescript
// src/pages/AdminJobApplications.tsx
const hireApplicant = async (applicationId: string, jobId: string) => {
  // 1. Call hire-applicant edge function
  const { error } = await supabase.functions.invoke("hire-applicant", {
    body: { applicationId, jobId },
  });

  if (error) throw error;

  // Backend logic:
  // 1. Update job_applications status to 'hired'
  // 2. Extract email from applicant
  // 3. Create user record (temporary password)
  // 4. Assign role based on job_type
  // 5. Create user_role record
  // 6. Send welcome email with login credentials
  // 7. Log action in audit_logs

  toast.success("Applicant hired! Credentials sent to email.");
};
```

---

**End of Detailed Features Documentation**  
**For quick reference, see:** [MASTER_FEATURE_INVENTORY.md](MASTER_FEATURE_INVENTORY.md)  
**For operational guides, see:** [docs/README.md](docs/README.md)
