import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { useCart } from "@/hooks/useCart";
import { supabase } from "@/integrations/supabase/client";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
const Cart = () => {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showLoginDialog, setShowLoginDialog] = useState(false);
  const {
    cartItems,
    loading,
    updateQuantity,
    removeFromCart
  } = useCart();
  useEffect(() => {
    supabase.auth.getSession().then(({
      data: {
        session
      }
    }) => {
      setIsAuthenticated(!!session);
    });
    const {
      data: {
        subscription
      }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(!!session);
    });
    return () => subscription.unsubscribe();
  }, []);
  const subtotal = cartItems.reduce((sum, item) => {
    if (!item.product) return sum;
    const basePrice = item.product.price ?? 0;
    const variantAdjustment = item.variant?.price_adjustment ?? 0;
    const itemPrice = basePrice + variantAdjustment;
    return sum + itemPrice * item.quantity;
  }, 0);
  const shipping = subtotal > 100 ? 0 : 10;
  const total = Math.max(0, subtotal + shipping);
  const handleCheckout = () => {
    if (!isAuthenticated) {
      setShowLoginDialog(true);
    } else {
      navigate("/checkout");
    }
  };
  if (loading) {
    return <div className="min-h-screen flex flex-col">
        <Navigation />
        <div className="container mx-auto px-4 py-8 flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading cart...</p>
          </div>
        </div>
        <Footer />
      </div>;
  }
  return <div className="min-h-screen flex flex-col">
      <Navigation />
      
      <div className="container mx-auto px-4 py-8 flex-1">
        <h1 className="text-4xl font-bold mb-8">Shopping Cart</h1>

        {cartItems.length === 0 ? <div className="text-center py-20">
            <p className="text-muted-foreground text-lg mb-6">Your cart is empty</p>
            <Link to="/products">
              <Button size="lg">Continue Shopping</Button>
            </Link>
          </div> : <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-4 opacity-100">
              {cartItems.map(item => {
            // Safely calculate prices with null checks
            const basePrice = item.product?.price ?? 0;
            const variantAdjustment = item.variant?.price_adjustment ?? 0;
            const itemPrice = basePrice + variantAdjustment;
            const itemTotal = itemPrice * item.quantity;

            // Validate item has required data
            if (!item.product) {
              return null;
            }
            return <div key={item.id} className="flex gap-4 border rounded-lg p-4 hover:border-primary/50 transition-colors">
                    <div className="w-24 h-32 overflow-hidden rounded bg-muted flex-shrink-0">
                      {item.product.image_url ? <img src={item.product.image_url} alt={item.product.name} className="w-full h-full object-cover" loading="lazy" /> : <div className="w-full h-full bg-muted flex items-center justify-center text-muted-foreground text-xs">
                          No Image
                        </div>}
                    </div>
                    
                    <div className="flex-1 flex flex-col justify-between min-w-0">
                      <div>
                        <h3 className="font-semibold truncate">{item.product.name}</h3>
                        {item.variant && (item.variant.size || item.variant.color) && <p className="text-sm text-muted-foreground mt-1">
                            {item.variant.size && `Size: ${item.variant.size}`}
                            {item.variant.size && item.variant.color && " • "}
                            {item.variant.color && `Color: ${item.variant.color}`}
                          </p>}
                        <p className="text-xs text-muted-foreground mt-1">
                          ${itemPrice.toFixed(2)} each
                        </p>
                      </div>
                      
                      <div className="flex items-center gap-3 mt-2">
                        <div className="border rounded-sm items-center justify-start flex flex-row opacity-100">
                          <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-muted" onClick={() => updateQuantity(item.id, item.quantity - 1)} disabled={item.quantity <= 1} aria-label="Decrease quantity">
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="w-10 text-center text-sm font-medium">{item.quantity}</span>
                          <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-muted" onClick={() => updateQuantity(item.id, item.quantity + 1)} aria-label="Increase quantity">
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                        
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => removeFromCart(item.id)} aria-label="Remove item">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="text-right flex flex-col justify-between">
                      <p className="font-bold text-lg">${itemTotal.toFixed(2)}</p>
                    </div>
                  </div>;
          }).filter(Boolean)}
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="border rounded-lg p-6 sticky top-24">
                <h2 className="text-xl font-bold mb-6">Order Summary</h2>
                
                <div className="space-y-3 mb-6">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-semibold">${subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Shipping</span>
                    <span className="font-semibold">
                      {shipping === 0 ? "FREE" : `$${shipping.toFixed(2)}`}
                    </span>
                  </div>
                  <div className="border-t pt-3 flex justify-between text-lg">
                    <span className="font-bold">Total</span>
                    <span className="font-bold">${total.toFixed(2)}</span>
                  </div>
                </div>

                <Button size="lg" className="w-full mb-3 gradient-primary btn-glow" onClick={handleCheckout}>
                  Proceed to Checkout
                </Button>
                
                <Link to="/products">
                  <Button size="lg" variant="outline" className="w-full">
                    Continue Shopping
                  </Button>
                </Link>
              </div>
            </div>
          </div>}
      </div>

      <Footer />

      <AlertDialog open={showLoginDialog} onOpenChange={setShowLoginDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Login Required</AlertDialogTitle>
            <AlertDialogDescription>
              You need to log in or create an account to proceed with checkout. 
              Your cart items will be saved for you.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Continue Shopping</AlertDialogCancel>
            <AlertDialogAction asChild>
              <Link to="/auth">Log In / Sign Up</Link>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>;
};
export default Cart;