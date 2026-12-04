# Supabase Storage Setup — Luxees Admin Dashboard

Step-by-step guide to set up Supabase Storage for product images.

> **Prerequisites:** Node.js + npm installed, Next.js + React + TypeScript project, Supabase account.  
> **Supabase project ref:** `sburayooxkrtspryhlhg`

---

## Step 1 — Install Supabase CLI

```bash
npm install -g supabase
```

Verify installation:

```bash
supabase --version
```

## Step 2 — Login to Supabase

```bash
supabase login
```

This opens a browser window to authenticate. A session token is saved locally.

## Step 3 — Initialize Supabase in the Project

```bash
supabase init
```

Creates a `supabase/` directory with:

- `config.toml` — project configuration
- `migrations/` — database migrations folder
- `functions/` — Edge Functions folder (if applicable)

## Step 4 — Link to Your Remote Project

```bash
supabase link --project-ref sburayooxkrtspryhlhg
```

Confirm the link:

```bash
supabase status
```

Expected output:

```
Linked project: sburayooxkrtspryhlhg
Project URL: https://sburayooxkrtspryhlhg.supabase.co
Anon key: eyJhbG...
Service role key: eyJhbG...
```

## Step 5 — Create the Database Migrations

Each migration is a SQL file in `supabase/migrations/`. Create them with:

```bash
supabase migration new create_products_table
```

**Do not create migrations manually** — use the above command so the timestamp prefix is correct. Below is the SQL content each migration should contain.

### Migration 5a — Create `products` table

Create the file and add:

```sql
CREATE TABLE public.products (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title         text NOT NULL,
  slug          text NOT NULL UNIQUE,
  description   text,
  price         numeric(10,2) NOT NULL DEFAULT 0,
  main_image    text,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

-- Auto-update updated_at on row update
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Index on slug for fast lookups
CREATE INDEX IF NOT EXISTS products_slug_idx ON public.products (slug);

-- Enable RLS
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

-- Public read access
CREATE POLICY "products_public_select"
  ON public.products FOR SELECT
  USING (true);

-- Authenticated insert
CREATE POLICY "products_auth_insert"
  ON public.products FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Authenticated update
CREATE POLICY "products_auth_update"
  ON public.products FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Authenticated delete
CREATE POLICY "products_auth_delete"
  ON public.products FOR DELETE
  TO authenticated
  USING (true);
```

### Migration 5b — Create `product_images` table

```bash
supabase migration new create_product_images_table
```

```sql
CREATE TABLE public.product_images (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id    uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  image_url     text NOT NULL,
  storage_path  text NOT NULL,
  is_main       boolean NOT NULL DEFAULT false,
  sort_order    int NOT NULL DEFAULT 0,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- Prevent duplicate uploads
CREATE UNIQUE INDEX idx_product_images_storage_path
  ON public.product_images (product_id, storage_path);

-- Only one main image per product
CREATE UNIQUE INDEX idx_product_images_one_main
  ON public.product_images (product_id) WHERE is_main = true;

-- Indexes
CREATE INDEX idx_product_images_product_id ON public.product_images (product_id);
CREATE INDEX idx_product_images_sort_order ON public.product_images (product_id, sort_order);

-- Trigger: when is_main is set, demote other images and update products.main_image
CREATE OR REPLACE FUNCTION public.sync_product_main_image()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
    IF NEW.is_main THEN
      UPDATE public.products
      SET main_image = NEW.image_url, updated_at = now()
      WHERE id = NEW.product_id;

      UPDATE public.product_images
      SET is_main = false
      WHERE product_id = NEW.product_id AND id <> NEW.id AND is_main = true;
    END IF;
    RETURN NEW;

  ELSIF TG_OP = 'DELETE' THEN
    IF OLD.is_main THEN
      UPDATE public.product_images
      SET is_main = true
      WHERE product_id = OLD.product_id AND id <> OLD.id
      ORDER BY sort_order ASC, created_at ASC
      LIMIT 1;

      IF NOT FOUND THEN
        UPDATE public.products
        SET main_image = NULL, updated_at = now()
        WHERE id = OLD.product_id;
      ELSE
        UPDATE public.products
        SET main_image = (
          SELECT image_url FROM public.product_images
          WHERE product_id = OLD.product_id AND is_main = true
          LIMIT 1
        ), updated_at = now()
        WHERE id = OLD.product_id;
      END IF;
    END IF;
    RETURN OLD;
  END IF;
END;
$$;

CREATE TRIGGER trg_sync_product_main_image
  AFTER INSERT OR UPDATE OF is_main OR DELETE
  ON public.product_images
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_product_main_image();

-- Enable RLS
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;

-- Public read access
CREATE POLICY "product_images_public_select"
  ON public.product_images FOR SELECT
  USING (true);

-- Authenticated insert
CREATE POLICY "product_images_auth_insert"
  ON public.product_images FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Authenticated update
CREATE POLICY "product_images_auth_update"
  ON public.product_images FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Authenticated delete
CREATE POLICY "product_images_auth_delete"
  ON public.product_images FOR DELETE
  TO authenticated
  USING (true);
```

> **Note for admin-only access:** Replace `TO authenticated` with an admin role check:
>
> ```sql
> CREATE POLICY "product_images_admin_insert"
>   ON public.product_images FOR INSERT
>   TO authenticated
>   WITH CHECK (
>     EXISTS (
>       SELECT 1 FROM public.user_roles
>       WHERE user_id = auth.uid() AND role = 'admin' AND active = true
>     )
>   );
> ```
>
> Apply the same pattern for UPDATE and DELETE policies.

### Migration 5c — Create storage bucket

```bash
supabase migration new create_storage_bucket
```

```sql
-- Create bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  true,
  5242880,
  ARRAY['image/png', 'image/jpeg', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Ensure RLS is enabled
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Public read
CREATE POLICY "product_images_public_read"
ON storage.objects FOR SELECT
USING (bucket_id = 'product-images');

-- Authenticated upload
CREATE POLICY "product_images_auth_insert"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'product-images');

-- Authenticated update
CREATE POLICY "product_images_auth_update"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'product-images');

-- Authenticated delete
CREATE POLICY "product_images_auth_delete"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'product-images');

-- Admin-only variants (use instead of the authenticated policies above if needed):
-- CREATE POLICY "product_images_admin_insert"
-- ON storage.objects FOR INSERT
-- TO authenticated
-- WITH CHECK (
--   bucket_id = 'product-images'
--   AND auth.jwt() ->> 'role' = 'admin'
-- );
```

## Step 6 — Push Migrations to Remote

Dry-run first to review the SQL:

```bash
supabase db diff
```

Apply migrations:

```bash
supabase db push
```

Confirm they were applied:

```bash
supabase migration list
```

## Step 7 — Verify Storage Setup

List buckets:

```bash
supabase storage ls
```

Upload a test image:

```bash
echo "test" > /tmp/test.webp
supabase storage cp /tmp/test.webp ss:///product-images/products/test/test.webp
```

Verify the public URL resolves:

```bash
curl -I "https://sburayooxkrtspryhlhg.supabase.co/storage/v1/object/public/product-images/products/test/test.webp"
```

Expected: `HTTP/2 200` or `HTTP/1.1 200 OK`.

## Step 8 — Local Development

Start the local Supabase stack:

```bash
supabase start
```

This gives you local Postgres + Storage + Auth + Edge Functions at `http://localhost:54321`.

Set environment variables:

**.env.local** (local):

```
NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<key from supabase start output>
```

**.env.production** (or Vercel env vars):

```
NEXT_PUBLIC_SUPABASE_URL=https://sburayooxkrtspryhlhg.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIs...
```

The client in `src/integrations/supabase/client.ts` reads these env vars and falls back to bundled values.

Other local commands:

```bash
# Stop (preserves data)
supabase stop

# Stop and delete all data
supabase stop --no-backup

# Reset database (re-applies all migrations)
supabase db reset

# Generate TypeScript types from schema (re-run after every migration)
supabase gen types typescript --linked > src/types/database.generated.ts
```

## Step 9 — TypeScript Public URL Helper

Add this to `src/lib/productStorage.ts`:

```typescript
import { supabase } from "@/integrations/supabase/client";

const BUCKET = "product-images";

export function getPublicUrl(storagePath: string): string {
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(storagePath);
  return data.publicUrl;
}
```

The `uploadImage` function builds the correct storage path:

```typescript
const storagePath = `products/${productId}/${fileName}`;
// Example: "products/a1b2c3d4/black-bag-550e8400.webp"
```

**Correct path format:** `products/{productId}/{filename}` — no leading slash, no double slashes.

**What NOT to do:**

| Anti-pattern                                                                             | Why it breaks                                                       |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| String concatenation: `` `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}` `` | Breaks if Supabase changes URL format. Always use `getPublicUrl()`. |
| `createSignedUrl()` on a public bucket                                                   | Unnecessary. `getPublicUrl()` is instant and free.                  |
| Leading slash: `/products/uuid/file.webp`                                                | Causes **400**. SDK double-encodes the leading slash.               |
| Double slashes: `products//uuid//file.webp`                                              | Causes **400**. Supabase treats `//` as path traversal.             |

## Step 10 — Troubleshooting

| #   | Symptom                                        | Root Cause                            | Fix                                                                                 |
| --- | ---------------------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------------- |
| 1   | `"Bucket not found"` or 404                    | Bucket doesn't exist or isn't public  | Run `supabase storage ls`. Check `storage.buckets` has `public = true`.             |
| 2   | `"new row violates row-level security policy"` | RLS policy missing or wrong bucket_id | `SELECT * FROM pg_policies WHERE tablename = 'objects'`. Confirm bucket_id matches. |
| 3   | 400 — `storage_path` has leading `/`           | Path starts with `/products/...`      | Remove leading slash.                                                               |
| 4   | 400 — double slashes in path                   | `products//uuid//file.webp`           | Sanitize path before upload. Log `storagePath` to verify.                           |
| 5   | `"MIME type not allowed"`                      | File type not in `allowed_mime_types` | Update bucket's `allowed_mime_types` or convert file.                               |
| 6   | `"File too large"` / 413                       | File exceeds `file_size_limit` (5MB)  | Compress image or increase limit via migration.                                     |
| 7   | `"JWT token is missing"` / 401                 | Auth token missing or expired         | `const { data: { session } } = await supabase.auth.getSession()` before upload.     |
| 8   | Upload succeeds, file not visible              | Bucket name mismatch in code vs DB    | Check `BUCKET` constant matches `storage.buckets.id`. Case-sensitive.               |

### Debugging Commands

```bash
# Check bucket config
supabase db query "SELECT id, name, public, file_size_limit, allowed_mime_types FROM storage.buckets WHERE id = 'product-images';"

# List RLS policies on storage.objects
supabase db query "SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual FROM pg_policies WHERE tablename = 'objects';"

# Test public URL
curl -s -o /dev/null -w "%{http_code}" "https://sburayooxkrtspryhlhg.supabase.co/storage/v1/object/public/product-images/products/test/test.webp"
```

---

## Key Files Reference

| File                                  | Purpose                                 |
| ------------------------------------- | --------------------------------------- |
| `src/lib/productStorage.ts`           | Upload, delete, reorder, URL generation |
| `src/integrations/supabase/client.ts` | Supabase client initialization          |
| `src/integrations/supabase/types.ts`  | TypeScript types (Database, Tables)     |
| `src/types/product.ts`                | Product and ProductImage domain types   |
| `src/types/database.ts`               | StorageUploadResult type                |
| `supabase/migrations/*.sql`           | All migration files                     |
| `supabase/config.toml`                | Supabase project configuration          |
