# CSV Import/Export Guide for LUXE Admin

> **When to read:** before importing or exporting products in Admin
> **Read time:** 5-10 minutes

## Overview

The CSV import/export feature allows bulk management of products in the LUXE admin dashboard.

## Operational Prerequisites

Before using import/export in non-local environments, confirm:

- Frontend `VITE_*` env variables are set in Vercel.
- Required Edge Function secrets are set in Supabase.
- You can sync local frontend envs with `npm run env:sync`.

---

## Export Products

### How to Export

1. Navigate to **Admin → Products**
2. Click **Export CSV** button
3. A CSV file will download with all current products

### Export Format

The exported CSV includes:

- ID (UUID)
- Name
- Description
- Category
- Price (PKR)
- Sale Price (PKR, if applicable)
- Stock
- Featured (Yes/No)
- New Arrival (Yes/No)

---

## Import Products

### Step 1: Download Template

1. Click **Import** dropdown
2. Select **Download Template**
3. Open the template in Excel, Google Sheets, or any CSV editor

### Step 2: Fill in Product Data

#### Required Fields

- **Name**: Product name (min 3 characters)
- **Description**: Product description
- **Category**: Must match existing category slug (e.g., "dresses", "tops", "bottoms")
- **Price**: Original price in PKR (numeric, > 0)
- **Stock**: Available quantity (numeric, >= 0)

#### Optional Fields

- **Sale_Price**: Discounted price in PKR (leave empty if not on sale)
- **Is_Featured**: "Yes" or "No" (default: No)
- **Is_New_Arrival**: "Yes" or "No" (default: No)
- **Stripe_Enabled**: "Yes" or "No" (default: No)

### Step 3: Upload CSV

1. Click **Import** dropdown
2. Select **Upload CSV**
3. Choose your filled CSV file
4. Wait for import confirmation

---

## CSV Format Rules

### Valid Example

```csv
"Name","Description","Category","Price","Sale_Price","Stock","Is_Featured","Is_New_Arrival","Stripe_Enabled"
"Premium Silk Dress","Elegant silk dress perfect for formal occasions","dresses","12500","10000","50","Yes","Yes","Yes"
"Cotton Casual Top","Comfortable cotton top for everyday wear","tops","2500","","100","No","No","Yes"
```

### Important Notes

- All fields should be enclosed in double quotes
- Use commas to separate fields
- Leave Sale_Price empty (not 0) if product is not on sale
- Category must match existing category slugs exactly
- Boolean fields accept: "Yes"/"No" or "true"/"false" (case-insensitive)

---

## Validation Rules

### Name

- Minimum 3 characters
- Required

### Price

- Must be numeric
- Must be greater than 0
- Required

### Stock

- Must be numeric
- Must be 0 or greater
- Required

### Category

- Must match existing category in database
- Case-sensitive
- Required

### Sale Price

- Must be numeric if provided
- Should be less than regular price
- Optional

---

## Batch Processing

- Import processes up to **100 products per batch**
- Large imports are automatically split into batches
- Progress is shown during import
- Failed rows are reported at the end

---

## Troubleshooting

### "Missing required headers"

Ensure your CSV has all required column headers: Name, Description, Category, Price, Stock

### "Invalid price for [Product Name]"

Check that the price is a valid number greater than 0

### "Invalid stock for [Product Name]"

Check that stock is a valid number (0 or greater)

### "Row X: Product name must be at least 3 characters"

Product names must be at least 3 characters long

### Import partially failed

Some products imported successfully, others failed. Check the error message for details on which rows failed and why.

---

## Best Practices

1. **Start Small**: Test with 5-10 products first
2. **Validate Data**: Check all prices, stock levels, and categories before import
3. **Backup First**: Export existing products before doing a large import
4. **Use Template**: Always start with the downloaded template
5. **Check Categories**: Ensure all category slugs exist in your database
6. **Review After Import**: Check the products page to verify imported data

---

## Bulk Operations

After import, you can use bulk operations to:

- Mark multiple products as Featured
- Mark multiple products as New Arrivals
- Set stock levels for multiple products
- Delete multiple products

Select products using checkboxes, then use the **Bulk Actions** dropdown.

---

## Support

For issues or questions about CSV import/export, contact the development team or check the application logs for detailed error messages.
