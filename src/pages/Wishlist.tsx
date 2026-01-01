import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { ProductCard } from "@/components/ProductCard";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useCart } from "@/hooks/useCart";
import { useFavorites } from "@/hooks/useFavorites";
import { Loader2, Heart, ShoppingCart, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface Product {
  id: string;
  name: string;
  price: number;
  image_url: string;
  category: string;
  stock: number;
}

interface FavoriteWithProduct {
  id: string;
  product_id: string;
  products: Product;
}

export default function Wishlist() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { addToCart } = useCart();
  const { favorites, loading, removeFavorite } = useFavorites();
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [products, setProducts] = useState<Record<string, Product>>({});
  const [productsLoading, setProductsLoading] = useState(true);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!session) {
        navigate("/auth");
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [navigate]);

  useEffect(() => {
    const fetchProducts = async () => {
      if (favorites.length === 0) {
        setProducts({});
        setProductsLoading(false);
        return;
      }

      try {
        setProductsLoading(true);
        const productIds = favorites.map(fav => fav.product_id);
        
        const { data, error } = await supabase
          .from("products")
          .select("id, name, price, image_url, category, stock")
          .in("id", productIds);

        if (error) throw error;

        const productsMap = (data || []).reduce((acc, product) => {
          acc[product.id] = product;
          return acc;
        }, {} as Record<string, Product>);

        setProducts(productsMap);
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to load product details",
          variant: "destructive",
        });
      } finally {
        setProductsLoading(false);
      }
    };

    fetchProducts();
  }, [favorites, toast]);

  const handleMoveToCart = async (productId: string, productName: string) => {
    setActionLoading(`cart-${productId}`);
    try {
      const success = await addToCart(productId, null, 1);
      if (success) {
        await removeFavorite(productId);
        toast({
          title: "Moved to cart",
          description: `${productName} has been added to your cart`,
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to move item to cart",
        variant: "destructive",
      });
    } finally {
      setActionLoading(null);
    }
  };

  const handleRemoveFromWishlist = async (productId: string) => {
    setActionLoading(`remove-${productId}`);
    try {
      await removeFavorite(productId);
      toast({
        title: "Removed",
        description: "Item removed from wishlist",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to remove item from wishlist",
        variant: "destructive",
      });
    } finally {
      setActionLoading(null);
    }
  };

  const handleClearWishlist = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user?.id) return;

      const { error } = await supabase
        .from("favorites")
        .delete()
        .eq("user_id", session.user.id);

      if (error) throw error;

      toast({
        title: "Wishlist cleared",
        description: "All items removed from your wishlist",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to clear wishlist",
        variant: "destructive",
      });
    }
  };

  if (loading || productsLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navigation />
        <main className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </main>
        <Footer />
      </div>
    );
  }

  const favoritesWithProducts = favorites
    .map(fav => ({
      ...fav,
      product: products[fav.product_id]
    }))
    .filter(fav => fav.product);

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <main className="flex-1">
        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="mb-8 flex items-center justify-between">
              <div>
                <h1 className="text-4xl font-bold mb-2 flex items-center gap-2">
                  <Heart className="h-8 w-8 text-primary fill-primary" />
                  My Wishlist
                </h1>
                <p className="text-muted-foreground">
                  {favoritesWithProducts.length === 0
                    ? "Your wishlist is empty. Start adding your favorite items!"
                    : `${favoritesWithProducts.length} ${favoritesWithProducts.length === 1 ? 'item' : 'items'} saved`}
                </p>
              </div>
              {favoritesWithProducts.length > 0 && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" size="sm">
                      <Trash2 className="h-4 w-4 mr-2" />
                      Clear All
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Clear wishlist?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will remove all {favoritesWithProducts.length} items from your wishlist. This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={handleClearWishlist} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                        Clear All
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>

            {favoritesWithProducts.length === 0 ? (
              <div className="text-center py-16">
                <Heart className="h-24 w-24 mx-auto mb-4 text-muted-foreground/30" />
                <h2 className="text-2xl font-semibold mb-2">No favorites yet</h2>
                <p className="text-muted-foreground mb-6">
                  Browse our products and click the heart icon to save items here
                </p>
                <Button onClick={() => navigate("/products")} variant="outline">
                  Start Shopping
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {favoritesWithProducts.map((fav) => (
                  <div key={fav.id} className="relative group">
                    <ProductCard 
                      id={fav.product.id}
                      name={fav.product.name}
                      price={fav.product.price}
                      image={fav.product.image_url || ""}
                      category={fav.product.category}
                      stock={fav.product.stock}
                    />
                    <div className="mt-3 flex gap-2">
                      <Button
                        onClick={() => handleMoveToCart(fav.product_id, fav.product.name)}
                        disabled={actionLoading !== null || fav.product.stock === 0}
                        className="flex-1"
                        size="sm"
                      >
                        {actionLoading === `cart-${fav.product_id}` ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <>
                            <ShoppingCart className="h-4 w-4 mr-2" />
                            Move to Cart
                          </>
                        )}
                      </Button>
                      <Button
                        onClick={() => handleRemoveFromWishlist(fav.product_id)}
                        disabled={actionLoading !== null}
                        variant="destructive"
                        size="sm"
                        className="px-3"
                      >
                        {actionLoading === `remove-${fav.product_id}` ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
