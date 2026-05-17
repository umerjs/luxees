# 🎨 Luxury UI — Quick Reference Card

## Copy-Paste Class Combinations

### 🃏 Product Card Structure
```tsx
// Card wrapper
className="group luxury-card rounded-2xl overflow-hidden gpu-accelerated h-full transition-all duration-300 hover:-translate-y-1.5"

// Image container
className="relative aspect-[3/4] overflow-hidden bg-muted"

// Image
className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"

// Add to Cart button (hover reveal)
className="absolute bottom-3 left-3 right-3 btn-primary rounded-full opacity-0 translate-y-3 pointer-events-none transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0 group-hover:pointer-events-auto"

// Wishlist button
className="flex h-9 w-9 items-center justify-center rounded-full bg-card/90 backdrop-blur-sm text-muted-foreground transition-all duration-300 hover:text-primary hover:scale-105"

// Product name
className="font-display text-lg font-semibold text-foreground line-clamp-2 transition-colors duration-200 group-hover:text-primary"

// Category
className="font-sans text-xs font-medium uppercase tracking-wider text-muted-foreground"

// Price
className="font-sans text-base font-bold text-primary"

// Original price (strikethrough)
className="font-sans text-sm text-muted-foreground line-through"
```

---

### 📋 LuxurySelect
```tsx
// Trigger
className="bg-card border-border rounded-xl px-4 py-2.5 h-auto min-h-[44px] text-foreground text-sm font-sans transition-all duration-200 focus:ring-2 focus:ring-primary/30 focus:border-primary hover:border-primary/50"

// Content
className="bg-popover border-border rounded-xl overflow-hidden shadow-[var(--shadow-dropdown)]"

// Item
className="px-4 py-2.5 text-sm font-sans text-foreground cursor-pointer transition-all duration-150 hover:bg-accent hover:text-accent-foreground data-[state=checked]:text-primary data-[state=checked]:font-semibold"
```

---

### 🏷️ Badges
```tsx
// Sale badge (use CSS class)
className="badge-sale"
// Or Badge component
<Badge variant="sale">SALE</Badge>

// New badge (use CSS class)
className="badge-new"
// Or Badge component
<Badge variant="new">NEW</Badge>

// Promo badge (use CSS class)
className="badge-promo"
// Or Badge component
<Badge variant="promo">LIMITED</Badge>
```

---

### 🔘 Buttons
```tsx
// Primary CTA (use CSS class)
className="btn-primary rounded-full px-8 py-3"
// Or Button component
<Button className="rounded-full">Add to Cart</Button>

// Outline button (use CSS class)
className="btn-outline rounded-full px-8 py-3"
// Or Button component
<Button variant="outline" className="rounded-full">Learn More</Button>

// Ghost button (icon only)
<Button variant="ghost" size="icon">
  <Heart className="h-4 w-4" />
</Button>
```

---

### 📦 Empty State
```tsx
// Container
className="animate-fade-in flex flex-col items-center justify-center py-20 px-8"

// Card
className="luxury-card rounded-2xl p-12 text-center max-w-sm mx-auto shadow-[var(--shadow-lg)]"

// Icon wrapper
className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-accent mb-6"

// Icon
className="h-8 w-8 text-primary opacity-60"

// Title
className="font-display text-3xl font-semibold text-foreground mb-3"

// Description
className="font-sans text-sm text-muted-foreground leading-relaxed mb-8"

// CTA
className="btn-primary rounded-full px-8 py-3 animate-scale-in"
```

---

### 📝 Typography
```tsx
// Page title
className="font-display text-4xl md:text-5xl font-bold text-foreground tracking-tight"

// Section heading
className="font-display text-2xl md:text-3xl font-semibold text-foreground tracking-tight"

// Card title
className="font-display text-lg font-semibold text-foreground"

// UI label
className="font-sans text-sm font-medium text-foreground"

// Body text
className="font-sans text-sm text-muted-foreground leading-relaxed"

// Price
className="font-sans text-base font-bold text-primary"

// Category/metadata
className="font-sans text-xs font-medium uppercase tracking-wider text-muted-foreground"
```

---

### 🎴 Cards & Surfaces
```tsx
// Standard luxury card
className="luxury-card rounded-2xl p-6"

// Glass card (frosted)
className="glass-card rounded-2xl p-6"

// Card with hover lift
className="luxury-card rounded-2xl p-6 hover-lift"

// Card with GPU acceleration
className="luxury-card rounded-2xl p-6 gpu-accelerated transition-all duration-300 hover:-translate-y-1"
```

---

### 🎬 Animations
```tsx
// Fade in on mount
className="animate-fade-in"

// Slide up on mount
className="animate-slide-up"

// Scale in on mount
className="animate-scale-in"

// Shimmer loading
className="skeleton"

// Float animation (loop)
className="animate-float"

// Pulse slow (loop)
className="animate-pulse-slow"
```

---

### 🎯 Focus States
```tsx
// Standard focus ring
className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"

// Button focus (already included in Button component)
// No need to add manually

// Link focus
className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
```

---

### 📐 Layout
```tsx
// Page wrapper
className="page-wrapper"

// Section container
className="section-container"

// Product grid
className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"

// Hero gradient overlay
className="hero-gradient"
```

---

### 🎨 Shadows (Always use CSS vars)
```tsx
// Card shadow
className="shadow-[var(--shadow-card)]"

// Medium shadow (hover)
className="shadow-[var(--shadow-md)]"

// Large shadow (modals)
className="shadow-[var(--shadow-lg)]"

// Dropdown shadow
className="shadow-[var(--shadow-dropdown)]"

// Modal shadow
className="shadow-[var(--shadow-modal)]"
```

---

### 🎭 Hover Patterns
```tsx
// Card hover (lift + shadow)
className="transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[var(--shadow-lg)]"

// Image zoom on parent hover
className="transition-transform duration-300 group-hover:scale-105"

// Button reveal on parent hover
className="opacity-0 translate-y-3 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0"

// Color change on hover
className="transition-colors duration-200 hover:text-primary"

// Scale on hover
className="transition-transform duration-300 hover:scale-105"
```

---

### 🔧 Utility Combos
```tsx
// GPU-accelerated transform
className="gpu-accelerated"

// Hide scrollbar
className="scrollbar-hide"

// Safe area padding (mobile)
className="safe-area-bottom"

// Mobile nav padding
className="pb-mobile-nav"
```

---

## 🎯 Common Patterns

### Product Card Hover Reveal
```tsx
<div className="group luxury-card rounded-2xl overflow-hidden gpu-accelerated">
  <div className="relative">
    <img className="transition-transform duration-300 group-hover:scale-105" />
    <button className="absolute bottom-3 left-3 right-3 opacity-0 translate-y-3 
                       transition-all duration-300 
                       group-hover:opacity-100 group-hover:translate-y-0">
      Add to Cart
    </button>
  </div>
</div>
```

### Dropdown with Luxury Styling
```tsx
<LuxurySelect
  options={[...]}
  className="w-full sm:w-[200px]"
  aria-label="Sort products"
/>
```

### Empty State with Icon
```tsx
<EmptyState
  icon={ShoppingBag}
  title="Your cart is empty"
  description="..."
  action={{ label: "Shop Now", onClick: handleClick }}
/>
```

---

## 🚫 Never Use

- ❌ Tailwind shadow classes (`shadow-sm`, `shadow-md`, `shadow-lg`)
- ❌ Hardcoded colors (`text-gray-500`, `bg-zinc-800`)
- ❌ `font-display` on buttons or form labels
- ❌ `text-muted-foreground` on headings
- ❌ Native `<select>` elements
- ❌ Transitions without `duration-*` specified

---

## ✅ Always Use

- ✅ CSS shadow variables (`shadow-[var(--shadow-card)]`)
- ✅ Design system tokens (`text-primary`, `bg-card`)
- ✅ `font-display` for headings and product names
- ✅ `font-sans` for UI text and labels
- ✅ `text-foreground` for headings
- ✅ `LuxurySelect` for all dropdowns
- ✅ Explicit transition durations (`duration-300`)

---

**Print this. Pin it. Reference it.** 📌
