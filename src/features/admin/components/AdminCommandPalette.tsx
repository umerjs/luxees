"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Package,
  ShoppingCart,
  Users,
  LayoutDashboard,
  BarChart3,
  Mail,
  Settings,
  Search,
  Sparkles,
  ArrowRight,
  Loader2,
} from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/shared/ui/command";
import { supabase } from "@/shared/lib/supabase/client";
import { cn } from "@/shared/lib/utils";
import { logger } from "@/shared/lib/logger";

export function AdminCommandPalette() {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);
  const [results, setResults] = React.useState<{
    products: any[];
    orders: any[];
    customers: any[];
  }>({
    products: [],
    orders: [],
    customers: [],
  });

  const router = useRouter();
  const navigate = React.useCallback(
    (path: string) => router.push(path),
    [router],
  );

  // Keyboard shortcut listener (Cmd/Ctrl + K)
  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  // Debounced search logic with loading state
  React.useEffect(() => {
    if (!search || search.length < 2) {
      setResults({ products: [], orders: [], customers: [] });
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const delayDebounceFn = setTimeout(async () => {
      try {
        const [productsRes, ordersRes, customersRes] = await Promise.all([
          supabase
            .from("products")
            .select("id, name, category")
            .ilike("name", `%${search}%`)
            .limit(5),
          supabase
            .from("orders")
            .select("id, order_number, status")
            .ilike("order_number", `%${search}%`)
            .limit(5),
          supabase
            .from("profiles")
            .select("id, full_name, email")
            .or(`full_name.ilike.%${search}%,email.ilike.%${search}%`)
            .limit(5),
        ]);

        setResults({
          products: productsRes.data || [],
          orders: ordersRes.data || [],
          customers: customersRes.data || [],
        });
      } catch (error) {
        logger.error("Search error", error);
      } finally {
        setIsLoading(false);
      }
    }, 300);

    return () => {
      clearTimeout(delayDebounceFn);
      setIsLoading(false);
    };
  }, [search]);

  const runCommand = React.useCallback((command: () => void) => {
    setOpen(false);
    command();
  }, []);

  // Reusable styled icon wrapper with a softer, premium feel
  const IconBox = ({
    icon: Icon,
    colorClass = "text-amber-600 dark:text-amber-400",
    bgClass = "bg-amber-500/10 dark:bg-amber-500/10",
  }: {
    icon: any;
    colorClass?: string;
    bgClass?: string;
  }) => (
    <div
      className={cn(
        "w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300",
        bgClass,
        colorClass,
      )}
    >
      <Icon className="h-4.5 w-4.5" />
    </div>
  );

  return (
    <>
      {/* ── Premium Trigger Button ── */}
      <button
        onClick={() => setOpen(true)}
        className="hidden xl:flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-muted-foreground dark:text-zinc-400 
        bg-white/70 dark:bg-zinc-900/70 backdrop-blur-md
        hover:bg-white dark:hover:bg-zinc-800/80 
        transition-all duration-300 border border-border/50 dark:border-zinc-800/50 
        rounded-2xl shadow-sm hover:shadow-md hover:border-amber-200 dark:hover:border-amber-900/30 group"
      >
        <Search className="h-4 w-4 text-muted-foreground group-hover:text-amber-500 transition-colors duration-300" />
        <span className="tracking-wide">Search admin...</span>
        <kbd
          className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded-md 
        border border-border/60 dark:border-zinc-700/60 
        bg-muted/50 dark:bg-zinc-800/50 
        px-1.5 font-mono text-[10px] font-semibold text-muted-foreground dark:text-zinc-400 group-hover:border-amber-200 dark:group-hover:border-amber-900/30 transition-all"
        >
          <span className="text-xs">⌘</span>K
        </kbd>
      </button>

      {/* ── Cozy Command Dialog ── */}
      <CommandDialog open={open} onOpenChange={setOpen}>
        {/* Input Area with subtle backdrop */}
        <div className="flex items-center border-b border-border/50 dark:border-zinc-800/40 px-5 py-4 bg-white/50 dark:bg-zinc-950/50 backdrop-blur-sm">
          <Search className="h-5 w-5 text-muted-foreground mr-3 shrink-0 transition-colors duration-300" />
          <CommandInput
            placeholder="Search products, orders, customers, or commands..."
            value={search}
            onValueChange={setSearch}
            className="flex-1 h-10 text-base text-foreground dark:text-zinc-100 bg-transparent border-0 focus:ring-0 placeholder:text-muted-foreground dark:placeholder:text-zinc-500 font-medium"
          />

          {isLoading && (
            <Loader2 className="h-4 w-4 animate-spin text-amber-500 mr-2" />
          )}

          {search && !isLoading && (
            <button
              onClick={() => setSearch("")}
              className="p-1.5 rounded-full hover:bg-muted dark:hover:bg-zinc-800 text-muted-foreground hover:text-muted-foreground dark:hover:text-zinc-200 transition-all duration-200"
            >
              <span className="sr-only">Clear</span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          )}
        </div>

        <CommandList className="max-h-[420px] overflow-y-auto p-2 scrollbar-thin scrollbar-thumb-zinc-200 dark:scrollbar-thumb-zinc-800 scrollbar-track-transparent">
          <CommandEmpty className="py-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-muted dark:bg-zinc-900/50 flex items-center justify-center mx-auto mb-4 border border-border dark:border-zinc-800">
              <Sparkles className="h-7 w-7 text-muted-foreground" />
            </div>
            <p className="font-semibold text-foreground dark:text-zinc-100 mb-1">
              No results found
            </p>
            <p className="text-sm text-muted-foreground dark:text-zinc-400">
              Try adjusting your search or browse quick links below.
            </p>
          </CommandEmpty>

          {/* Dynamic Results: Products */}
          {results.products.length > 0 && (
            <CommandGroup heading="Products">
              {results.products.map((p) => (
                <CommandItem
                  key={p.id}
                  onSelect={() => runCommand(() => navigate(`/admin/products`))}
                  className={cn(
                    "rounded-xl transition-all duration-200 flex items-center gap-3 px-4 py-3 cursor-pointer group",
                    "hover:bg-muted dark:hover:bg-zinc-900/50",
                    "data-[selected=true]:bg-amber-50/80 dark:data-[selected=true]:bg-amber-950/20",
                    "data-[selected=true]:border data-[selected=true]:border-amber-200 dark:data-[selected=true]:border-amber-900/30",
                    "data-[selected=true]:shadow-sm",
                  )}
                >
                  <IconBox
                    icon={Package}
                    bgClass="bg-amber-50 dark:bg-amber-950/30"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm text-foreground dark:text-zinc-100 truncate">
                      {p.name}
                    </p>
                    {p.category && (
                      <p className="text-xs text-muted-foreground dark:text-zinc-400 mt-0.5">
                        {p.category}
                      </p>
                    )}
                  </div>
                  <ArrowRight className="h-4 w-4 text-foreground/80 dark:text-zinc-600 opacity-0 group-data-[selected=true]:opacity-100 group-data-[selected=true]:text-amber-500 transition-all" />
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {/* Dynamic Results: Orders */}
          {results.orders.length > 0 && (
            <CommandGroup heading="Orders">
              {results.orders.map((o) => (
                <CommandItem
                  key={o.id}
                  onSelect={() => runCommand(() => navigate(`/admin/orders`))}
                  className={cn(
                    "rounded-xl transition-all duration-200 flex items-center gap-3 px-4 py-3 cursor-pointer group",
                    "hover:bg-muted dark:hover:bg-zinc-900/50",
                    "data-[selected=true]:bg-blue-50/80 dark:data-[selected=true]:bg-blue-950/20",
                    "data-[selected=true]:border data-[selected=true]:border-blue-200 dark:data-[selected=true]:border-blue-900/30",
                    "data-[selected=true]:shadow-sm",
                  )}
                >
                  <IconBox
                    icon={ShoppingCart}
                    colorClass="text-blue-600 dark:text-blue-400"
                    bgClass="bg-blue-50 dark:bg-blue-950/30"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm text-foreground dark:text-zinc-100">
                      Order #{o.order_number}
                    </p>
                    {o.status && (
                      <p className="text-xs text-muted-foreground dark:text-zinc-400 mt-0.5 capitalize">
                        {o.status}
                      </p>
                    )}
                  </div>
                  <ArrowRight className="h-4 w-4 text-foreground/80 dark:text-zinc-600 opacity-0 group-data-[selected=true]:opacity-100 group-data-[selected=true]:text-blue-500 transition-all" />
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {/* Dynamic Results: Customers */}
          {results.customers.length > 0 && (
            <CommandGroup heading="Customers">
              {results.customers.map((c) => (
                <CommandItem
                  key={c.id}
                  onSelect={() =>
                    runCommand(() => navigate(`/admin/customers`))
                  }
                  className={cn(
                    "rounded-xl transition-all duration-200 flex items-center gap-3 px-4 py-3 cursor-pointer group",
                    "hover:bg-muted dark:hover:bg-zinc-900/50",
                    "data-[selected=true]:bg-pink-50/80 dark:data-[selected=true]:bg-pink-950/20",
                    "data-[selected=true]:border data-[selected=true]:border-pink-200 dark:data-[selected=true]:border-pink-900/30",
                    "data-[selected=true]:shadow-sm",
                  )}
                >
                  <IconBox
                    icon={Users}
                    colorClass="text-pink-600 dark:text-pink-400"
                    bgClass="bg-pink-50 dark:bg-pink-950/30"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm text-foreground dark:text-zinc-100 truncate">
                      {c.full_name || "Unnamed Customer"}
                    </p>
                    <p className="text-xs text-muted-foreground dark:text-zinc-400 mt-0.5 truncate">
                      {c.email}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-foreground/80 dark:text-zinc-600 opacity-0 group-data-[selected=true]:opacity-100 group-data-[selected=true]:text-pink-500 transition-all" />
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {/* Separator only if results exist */}
          {(results.products.length > 0 ||
            results.orders.length > 0 ||
            results.customers.length > 0) && (
            <CommandSeparator className="my-3 bg-muted dark:bg-zinc-800/50" />
          )}

          {/* Quick Links */}
          <CommandGroup heading="Quick Navigation">
            {[
              {
                label: "Dashboard",
                icon: LayoutDashboard,
                path: "/admin",
                color: "zinc",
              },
              {
                label: "Manage Products",
                icon: Package,
                path: "/admin/products",
                color: "amber",
              },
              {
                label: "View Orders",
                icon: ShoppingCart,
                path: "/admin/orders",
                color: "blue",
              },
              {
                label: "Analytics",
                icon: BarChart3,
                path: "/admin/analytics",
                color: "emerald",
              },
              {
                label: "Email Marketing",
                icon: Mail,
                path: "/admin/emails",
                color: "violet",
              },
              {
                label: "Settings",
                icon: Settings,
                path: "/admin/settings",
                color: "zinc",
              },
            ].map((item) => (
              <CommandItem
                key={item.label}
                onSelect={() => runCommand(() => navigate(item.path))}
                className={cn(
                  "rounded-xl transition-all duration-200 flex items-center gap-3 px-4 py-3 cursor-pointer group",
                  "hover:bg-muted dark:hover:bg-zinc-900/50",
                  "data-[selected=true]:bg-zinc-100 dark:data-[selected=true]:bg-zinc-800",
                  "data-[selected=true]:text-zinc-900 dark:data-[selected=true]:text-zinc-100",
                  "data-[selected=true]:shadow-sm",
                )}
              >
                <div
                  className={cn(
                    "w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300",
                    item.color === "zinc" &&
                      "bg-muted dark:bg-zinc-800 text-muted-foreground dark:text-zinc-400",
                    item.color === "amber" &&
                      "bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400",
                    item.color === "blue" &&
                      "bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400",
                    item.color === "emerald" &&
                      "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400",
                    item.color === "violet" &&
                      "bg-violet-50 dark:bg-violet-950/30 text-violet-600 dark:text-violet-400",
                  )}
                >
                  <item.icon className="h-4.5 w-4.5" />
                </div>
                <span className="font-medium text-sm text-foreground dark:text-zinc-300 group-hover:text-foreground dark:group-hover:text-zinc-100 transition-colors">
                  {item.label}
                </span>
                <ArrowRight className="h-4 w-4 text-foreground/80 dark:text-zinc-600 opacity-0 group-data-[selected=true]:opacity-100 group-data-[selected=true]:text-zinc-500 dark:group-data-[selected=true]:text-zinc-400 transition-all ml-auto" />
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>

        {/* Footer with helpful hint */}
        <div className="border-t border-border dark:border-zinc-800/50 px-5 py-3 bg-white/50 dark:bg-zinc-950/50 backdrop-blur-sm">
          <div className="flex items-center justify-between text-xs text-muted-foreground dark:text-zinc-400">
            <span>
              {search
                ? `${results.products.length + results.orders.length + results.customers.length} results`
                : "Use arrow keys to navigate"}
            </span>
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 rounded bg-muted dark:bg-zinc-800 border border-border dark:border-zinc-700 font-mono text-[10px]">
                  ↵
                </kbd>
                to select
              </span>
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 rounded bg-muted dark:bg-zinc-800 border border-border dark:border-zinc-700 font-mono text-[10px]">
                  esc
                </kbd>
                to close
              </span>
            </div>
          </div>
        </div>
      </CommandDialog>
    </>
  );
}
