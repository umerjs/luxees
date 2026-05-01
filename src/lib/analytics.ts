// Google Analytics 4 E-commerce Tracking Utilities

declare global {
    interface Window {
        gtag?: (...args: unknown[]) => void;
    }
}

// Product item structure for GA4
export interface AnalyticsProduct {
    item_id: string;
    item_name: string;
    price: number;
    quantity?: number;
    item_category?: string;
    item_category2?: string;
    item_brand?: string;
    item_variant?: string;
    index?: number;
}

// Helper to safely call gtag
const gtag = (...args: unknown[]) => {
    if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
        window.gtag(...args);
    }
};

// Format product for GA4
type ProductLike = Record<string, unknown> & {
    id?: string;
    product_id?: string;
    name?: string;
    title?: string;
    price?: number | string;
    sale_price?: number | string;
    category?: string;
    category_name?: string;
    variant?: string;
};

export const formatProduct = (product: ProductLike, quantity: number = 1, index?: number): AnalyticsProduct => ({
    item_id: product.id || product.product_id || '',
    item_name: product.name || product.title || '',
    price: parseFloat(String(product.price ?? product.sale_price ?? 0)),
    quantity,
    item_category: product.category || product.category_name || undefined,
    item_brand: 'Luxee',
    item_variant: product.variant || undefined,
    index,
});

// Revenue & Conversion Events

export const trackPurchase = (
    transactionId: string,
    value: number,
    items: AnalyticsProduct[],
    tax: number = 0,
    shipping: number = 0,
    currency: string = 'PKR'
) => {
    gtag('event', 'purchase', {
        transaction_id: transactionId,
        value,
        currency,
        tax,
        shipping,
        items,
    });
};

export const trackBeginCheckout = (value: number, items: AnalyticsProduct[], currency: string = 'PKR') => {
    gtag('event', 'begin_checkout', {
        value,
        currency,
        items,
    });
};

export const trackAddShippingInfo = (value: number, shippingTier: string, items: AnalyticsProduct[]) => {
    gtag('event', 'add_shipping_info', {
        value,
        currency: 'PKR',
        shipping_tier: shippingTier,
        items,
    });
};

export const trackAddPaymentInfo = (value: number, paymentType: string, items: AnalyticsProduct[]) => {
    gtag('event', 'add_payment_info', {
        value,
        currency: 'PKR',
        payment_type: paymentType,
        items,
    });
};

// Product Events

export const trackViewItem = (product: AnalyticsProduct, value?: number) => {
    gtag('event', 'view_item', {
        currency: 'PKR',
        value: value || product.price,
        items: [product],
    });
};

export const trackViewItemList = (items: AnalyticsProduct[], listName: string, listId?: string) => {
    gtag('event', 'view_item_list', {
        item_list_id: listId || listName.toLowerCase().replace(/\s+/g, '_'),
        item_list_name: listName,
        items,
    });
};

export const trackSelectItem = (product: AnalyticsProduct, listName: string, listId?: string) => {
    gtag('event', 'select_item', {
        item_list_id: listId || listName.toLowerCase().replace(/\s+/g, '_'),
        item_list_name: listName,
        items: [product],
    });
};

// Cart Events

export const trackAddToCart = (product: AnalyticsProduct, value?: number) => {
    gtag('event', 'add_to_cart', {
        currency: 'PKR',
        value: value || product.price * (product.quantity || 1),
        items: [product],
    });
};

export const trackRemoveFromCart = (product: AnalyticsProduct, value?: number) => {
    gtag('event', 'remove_from_cart', {
        currency: 'PKR',
        value: value || product.price * (product.quantity || 1),
        items: [product],
    });
};

export const trackViewCart = (value: number, items: AnalyticsProduct[]) => {
    gtag('event', 'view_cart', {
        currency: 'PKR',
        value,
        items,
    });
};

// User Engagement Events

export const trackAddToWishlist = (product: AnalyticsProduct, value?: number) => {
    gtag('event', 'add_to_wishlist', {
        currency: 'PKR',
        value: value || product.price,
        items: [product],
    });
};

export const trackSearch = (searchTerm: string) => {
    gtag('event', 'search', {
        search_term: searchTerm,
    });
};

export const trackSignUp = (method: string = 'email') => {
    gtag('event', 'sign_up', {
        method,
    });
};

export const trackLogin = (method: string = 'email') => {
    gtag('event', 'login', {
        method,
    });
};

// Custom Events

export const trackNewsletterSignup = (email: string) => {
    gtag('event', 'newsletter_signup', {
        method: 'popup',
    });
};

export const trackProductReview = (productId: string, rating: number) => {
    gtag('event', 'product_review', {
        product_id: productId,
        rating,
    });
};

export const trackRefund = (transactionId: string, value: number, items?: AnalyticsProduct[]) => {
    gtag('event', 'refund', {
        transaction_id: transactionId,
        value,
        currency: 'PKR',
        items,
    });
};
