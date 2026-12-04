"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import { Navigation } from "@/app/components/Navigation";
import { Footer } from "@/app/components/Footer";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  Home,
  ShoppingBag,
  Search,
  ArrowRight,
  Sparkles,
  Compass,
} from "lucide-react";
import { motion } from "framer-motion";
import { logger } from "@/shared/lib/logger";

const popularLinks = [
  { to: "/new-arrivals", label: "New Arrivals", icon: Sparkles },
  { to: "/products", label: "All Products", icon: ShoppingBag },
  { to: "/sale", label: "Sale", icon: Compass },
  { to: "/about", label: "About Us" },
  { to: "/contact", label: "Contact" },
  { to: "/faq", label: "FAQ" },
];

const NotFound = () => {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    logger.warn("404 Error: User attempted to access non-existent route", {
      pathname,
    });
  }, [pathname]);

  const handleSearch = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (searchQuery.trim()) {
        router.push(`/products?q=${encodeURIComponent(searchQuery.trim())}`);
      }
    },
    [searchQuery, router],
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />

      <main className="flex-1 flex items-center justify-center px-4 py-16 md:py-24">
        <div className="text-center max-w-2xl w-full">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="relative inline-block mb-8"
          >
            <div className="absolute inset-0 bg-linear-to-r from-primary/20 via-accent/20 to-primary/20 rounded-full blur-3xl scale-150" />
            <h1 className="relative text-[10rem] md:text-[12rem] font-black leading-none bg-linear-to-br from-primary via-accent to-primary bg-clip-text text-transparent select-none">
              404
            </h1>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
          >
            <h2 className="text-2xl md:text-3xl font-bold mb-3">
              Page Not Found
            </h2>
            <p className="text-base md:text-lg text-muted-foreground mb-8 max-w-md mx-auto">
              The page you're looking for doesn't exist or has been moved. Let's
              get you back on track.
            </p>
          </motion.div>

          <motion.form
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.25 }}
            onSubmit={handleSearch}
            className="relative max-w-md mx-auto mb-10"
          >
            <div className="relative flex items-center">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground pointer-events-none" />
              <Input
                type="search"
                placeholder="Search for products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-12 pr-4 h-14 text-base rounded-2xl bg-muted/50 border-border/50 focus:bg-background focus:border-primary/50"
                autoComplete="off"
              />
              {searchQuery && (
                <button
                  type="submit"
                  className="absolute right-2 top-1/2 -translate-y-1/2 h-10 px-4 bg-primary text-primary-foreground rounded-xl text-sm font-semibold flex items-center gap-1.5 hover:bg-primary/90 transition-colors"
                >
                  <span className="hidden sm:inline">Search</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </motion.form>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.35 }}
            className="flex flex-col sm:flex-row gap-3 justify-center mb-12"
          >
            <Link href="/">
              <Button size="lg" className="w-full sm:w-auto">
                <Home className="h-5 w-5 mr-2" />
                Back to Home
              </Button>
            </Link>
            <Link href="/products">
              <Button size="lg" variant="outline" className="w-full sm:w-auto">
                <ShoppingBag className="h-5 w-5 mr-2" />
                Browse Products
              </Button>
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.45 }}
            className="pt-8 border-t border-border/40"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground mb-5 flex items-center justify-center gap-2">
              <Compass className="h-3.5 w-3.5" />
              Popular Destinations
            </p>
            <div className="flex flex-wrap gap-2 justify-center">
              {popularLinks.map((link, index) => (
                <motion.div
                  key={link.to + link.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.55 + index * 0.04 }}
                >
                  <Link
                    href={link.to}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-full bg-muted/50 hover:bg-linear-to-r hover:from-primary/10 hover:to-accent/10 hover:text-foreground border border-border/30 hover:border-primary/30 transition-all"
                  >
                    {link.icon && (
                      <link.icon className="h-3.5 w-3.5 text-primary" />
                    )}
                    {link.label}
                  </Link>
                </motion.div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.7 }}
            className="mt-8"
          >
            <p className="text-xs text-muted-foreground/60">
              Path:{" "}
              <code className="font-mono text-[11px] bg-muted/50 px-2 py-0.5 rounded">
                {pathname}
              </code>
            </p>
          </motion.div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default NotFound;
